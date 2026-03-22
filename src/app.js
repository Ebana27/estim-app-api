import { Hono } from "hono";
import { getDatabaseUrl } from "./env.js";
import { pingDatabase } from "./db.js";
import { cors } from "hono/cors";
import { getPrismaForRequest } from "./db.js";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { randomUUID } from "crypto";

const app = new Hono();


// **ZOD - SCHEMA

// schema de la salle
const salleSchema = z.object({
  nom: z.string().min(1).max(255),
});

// schema de d'une annonce
const adSchema = z.object({
  titre: z.string().min(1, "Le titre est requis").max(100), // On augmente un peu la limite
  description: z.string().min(1).max(500).optional(), // Optionnel et plus permissif
  imageUrl: z.string().max(255).optional().nullable(), // chemin / URL retourné par /upload
  campusId: z.string().uuid().optional().nullable(), // CORRECTION ICI : On dit que c'est une string UUID optionnelle
});

const edtSchema = z.object({
  type: z.enum(["COURS", "DEVOIR", "PARTIEL"]),
  date: z.string().optional(),
  dateHeure: z.string().optional(),
  jourSemaine: z.enum(["LUNDI", "MARDI", "MERCREDI", "JEUDI", "VENDREDI", "SAMEDI", "DIMANCHE"]).optional(),
  heureDebut: z.string().optional(),
  heureFin: z.string().optional(),
  dureeMinutes: z.number().int().positive().optional().nullable(),
  description: z.string().optional(),
  campusId: z.string().uuid().optional().nullable(),
  semestreId: z.string().uuid().optional().nullable(),
  classeId: z.string().uuid().optional().nullable(),
  salleId: z.string().uuid().optional().nullable(),
  matiereId: z.string().uuid().optional().nullable(),
  professeurId: z.string().uuid().optional().nullable(),
});

// Helpers for schedule logic
const timeStringToMinutes = (time) => {
  if (!time || typeof time !== 'string') return null;
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const [, hourStr, minStr] = match;
  const hour = Number(hourStr);
  const minute = Number(minStr);
  if (Number.isNaN(hour) || Number.isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  return hour * 60 + minute;
};

const doTimeRangesOverlap = (aStart, aEnd, bStart, bEnd) => {
  if (aStart == null || aEnd == null || bStart == null || bEnd == null) return false;
  return aStart < bEnd && bStart < aEnd;
};

const getDayNameFromDate = (date) => {
  const days = ["DIMANCHE", "LUNDI", "MARDI", "MERCREDI", "JEUDI", "VENDREDI", "SAMEDI"];
  return days[date.getDay()];
};

const buildEventTimeInfo = (event) => {
  // Determine a day identifier and time range (minutes since midnight)
  const date = event.dateHeure ? new Date(event.dateHeure) : null;
  const jourSemaine = event.jourSemaine || (date ? getDayNameFromDate(date) : null);

  let startMin = null;
  let endMin = null;
  if (event.heureDebut) {
    startMin = timeStringToMinutes(event.heureDebut);
    if (event.heureFin) {
      endMin = timeStringToMinutes(event.heureFin);
    }
  }
  if (startMin == null && date) {
    startMin = date.getHours() * 60 + date.getMinutes();
  }

  if (endMin == null && event.dureeMinutes != null && startMin != null) {
    endMin = startMin + Number(event.dureeMinutes);
  }

  return { date, jourSemaine, startMin, endMin };
};

const checkSchedulingConflicts = async (prisma, candidate, ignoreUuid = null) => {
  const candidateInfo = buildEventTimeInfo(candidate);
  if (!candidateInfo.jourSemaine || candidateInfo.startMin == null || candidateInfo.endMin == null) {
    return null; // not enough info to check accurately
  }

  // Determine a window for date-based events
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayStart.getDate() + 30);
  dayEnd.setHours(23, 59, 59, 999);

  // If we have an exact date, narrow the range to that day
  if (candidateInfo.date) {
    const exactStart = new Date(candidateInfo.date);
    exactStart.setHours(0, 0, 0, 0);
    const exactEnd = new Date(candidateInfo.date);
    exactEnd.setHours(23, 59, 59, 999);
    dayStart.setTime(exactStart.getTime());
    dayEnd.setTime(exactEnd.getTime());
  }

  const baseWhere = {
    OR: [
      { jourSemaine: candidateInfo.jourSemaine },
      { dateHeure: { gte: dayStart, lte: dayEnd } },
    ],
  };

  // Build filters for class / salle / professeur
  const resourceFilters = [];
  if (candidate.classeId) resourceFilters.push({ classeId: candidate.classeId });
  if (candidate.salleId) resourceFilters.push({ salleId: candidate.salleId });
  if (candidate.professeurId) resourceFilters.push({ professeurId: candidate.professeurId });

  if (resourceFilters.length === 0) return null;

  const where = {
    AND: [baseWhere, { OR: resourceFilters }],
  };

  if (ignoreUuid) {
    where.AND.push({ uuid: { not: ignoreUuid } });
  }

  const candidates = await prisma.edtEvenement.findMany({ where });

  for (const existing of candidates) {
    const existingInfo = buildEventTimeInfo(existing);
    if (!existingInfo.startMin || !existingInfo.endMin) continue;

    // Si l'événement existant a une date précise, assurez-vous qu'on compare le bon jour
    if (existingInfo.date && candidateInfo.jourSemaine && existingInfo.jourSemaine !== candidateInfo.jourSemaine) {
      continue;
    }

    if (doTimeRangesOverlap(candidateInfo.startMin, candidateInfo.endMin, existingInfo.startMin, existingInfo.endMin)) {
      return {
        conflictWith: existing,
        message: `Conflit détecté avec un autre événement (${existing.type || 'cours'}) le même jour / même horaire`,
      };
    }
  }

  return null;
};

// -------------------
//    FIN SCHEMA
// -------------------

app.get("/health", (c) => {
  return c.json({
    ok: true,
    service: "estim-app-api",
    date: new Date().toISOString(),
  });
});

app.get("/db/ping", async (c) => {
  const databaseUrl = getDatabaseUrl(c.env);
  const runtime = c.env ? "worker" : "node";
  const startedAt = performance.now();

  if (!databaseUrl) {
    return c.json(
      {
        ok: false,
        error: "DATABASE_URL is not configured",
      },
      500,
    );
  }

  await pingDatabase({ databaseUrl, runtime });

  return c.json({
    ok: true,
    db: "up",
    latencyMs: Math.round((performance.now() - startedAt) * 100) / 100,
  });
});

app.onError((error, c) => {
  return c.json(
    {
      ok: false,
      error: error.message || "Internal server error",
    },
    500,
  );
});

// Autorisation
app.use('*', cors({
  origin: ['http://localhost:3000', 'http://localhost:3000/admin', 'http://localhost:4000', 'http://127.0.0.1:5173', 'http://localhost:5500', 'http://127.0.0.1:5500/index.html','http://localhost:5173', 'http://localhost:51212', 'https://estim-app.netlify.app'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

app.get('/', (c) => c.html(`
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>API ESTIM</title>
    <style>
        /* Reset de base */
        body, html { margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; height: 100%; }
        
        /* Le fond avec un léger dégradé */
        body {
            background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
            display: flex;
            justify-content: center;
            align-items: center;
            color: #333;
        }

        /* La carte principale */
        .container {
            padding: 40px 50px;
            border-radius: 16px;
            text-align: center;
            max-width: 500px;
            border-top: 6px solid goldenrod; /* Petite touche de couleur bleue */
        }

        /* Titre */
        h1 {
            margin: 0 0 10px 0;
            color: #111827;
            font-size: 2.5rem;
            letter-spacing: -1px;
        }

        /* Sous-titre */
        p {
            line-height: 1.6;
            color: #6b7280;
            font-size: 1.1rem;
            margin-bottom: 20px;
        }

        /* Le lien bouton */
        a {
            display: inline-block;
            margin-top: 10px;
            padding: 12px 24px;
            background-color: #3b82f6;
            color: white;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            transition: background-color 0.2s, transform 0.1s;
            box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.3);
        }

        a:hover {
            background-color: #2563eb;
            transform: translateY(-2px);
        }

        /* Petit texte footer */
        .footer {
            margin-top: 30px;
            font-size: 0.9rem;
            color: #9ca3af;
        }
    </style>
</head>
<body>
    <div class="container">
      <!-- Logo ESTIM (optionnel) -->
      <img src="https://s6.imgcdn.dev/YSMdVK.png" alt="YSMdVK.png" border="0" />
        <h1>🚀 API ESTIM</h1>
        <p>
            Bienvenue sSur l'API de gestion de la vie scolaire.<br>
            Utilisez les endpoints pour gérer les salles, les annonces et les emplois du temps.
        </p>
        
        <div class="footer">
            <p style="margin-bottom: 15px; font-size: 1rem;">Découvrez l'établissement ESTIM :</p>
            <a href="https://estim-app.netlify.app" target="_blank">Visiter le site officiel</a>
        </div>
    </div>
</body>
</html>
`));

// **Gestion des annonces

// ------------------------------
//     ACTION UTILISATEUR
// ------------------------------

// Lire les annonces :
app.get('/ad', async (c) => {
  const prisma = getPrismaForRequest(c);
  const annonces = await prisma.adAnnonce.findMany();
  return c.json({ ok: true, data: annonces });
});

// ------------------------------
//        ACTION ADMIN
// ------------------------------

// AJOUTER DES ANNONCES
app.post('/ad/add', zValidator('json', adSchema) ,async (c) => {
  const ad = c.req.valid('json');
  const prisma = getPrismaForRequest(c);
  const dateNow = new Date();

  try {
    const newAd = await prisma.adAnnonce.create({
      data: {
        uuid: randomUUID(),
        titre: ad.titre,
        description: ad.description,
        imageUrl: ad.imageUrl,
        publishAt: dateNow,
        campusId: ad.campusId || null
      },
    });
  return c.json({ ok: true, data: newAd });

  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la création en base de données" }, 500);
  }

});

// METTRE A JOUR DES ANNONCES
app.put('/ad/update/:id', zValidator('json', adSchema), async (c) => {
  const adId = c.req.param('id');
  const ad = c.req.valid('json');
  const prisma = getPrismaForRequest(c);

  try {
    const updatedAd = await prisma.adAnnonce.update({
      where: { uuid: adId },
      data: {
        titre: ad.titre,
        description: ad.description,
        imagePath: ad.imagePath,
        campusId: ad.campusId || null
      },
    });
    return c.json({ ok: true, data: updatedAd });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la mise à jour en base de données" }, 500);
  }
});

// SUPPRIMER DES ANNONCES
app.delete('/ad/delete/:id', async (c) => {
  const adId = c.req.param('id');
  const prisma = getPrismaForRequest(c);

  try {
    await prisma.adAnnonce.delete({
      where: { uuid: adId },
    });
    return c.json({ ok: true, message: "Annonce supprimée avec succès" });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la suppression en base de données" }, 500);
  }
});

// **Gestion des emplois du temps

// ------------------------------
//     ACTION UTILISATEUR
// ------------------------------

// Lecture des emplois du temps et filtrage :

// Affiche l'emploi du temps complet
app.get('/edt', async (c) => {
  const prisma = getPrismaForRequest(c);
  const edt = await prisma.edtEvenement.findMany();
  return c.json({ ok: true, data: edt });
});

// Affiche l'emploi du temps sur une semaine à partir d'une date de référence
app.get('/edt/week', async (c) => {
  const prisma = getPrismaForRequest(c);
  const dateParam = c.req.query('startDate') || c.req.query('date') || new Date().toISOString().slice(0, 10);
  const startDate = new Date(dateParam);
  if (Number.isNaN(startDate.getTime())) {
    return c.json({ ok: false, error: 'La date fournie est invalide' }, 400);
  }

  // Calcule le lundi de la semaine de référence
  const dayOfWeek = startDate.getDay();
  const monday = new Date(startDate);
  monday.setDate(startDate.getDate() - ((dayOfWeek + 6) % 7));
  monday.setHours(0, 0, 0, 0);

  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(d);
  }

  const weekStart = new Date(monday);
  const weekEnd = new Date(monday);
  weekEnd.setDate(monday.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  // Récupère les événements qui ont une date précise durant cette semaine
  const eventsWithDate = await prisma.edtEvenement.findMany({
    where: {
      dateHeure: {
        gte: weekStart,
        lte: weekEnd,
      },
    },
  });

  // Récupère les événements récurrents (par jour de semaine)
  const eventsRecurring = await prisma.edtEvenement.findMany({
    where: {
      jourSemaine: {
        in: [
          "LUNDI",
          "MARDI",
          "MERCREDI",
          "JEUDI",
          "VENDREDI",
          "SAMEDI",
          "DIMANCHE",
        ],
      },
    },
  });

  const sortByStartTime = (a, b) => {
    const aInfo = buildEventTimeInfo(a);
    const bInfo = buildEventTimeInfo(b);

    const aStart = aInfo.startMin ?? Number.MAX_SAFE_INTEGER;
    const bStart = bInfo.startMin ?? Number.MAX_SAFE_INTEGER;

    return aStart - bStart;
  };

  const result = days.map((day) => {
    const jourSemaine = getDayNameFromDate(day);
    const dateIso = day.toISOString().slice(0, 10);

    const exact = eventsWithDate.filter((e) => {
      const d = e.dateHeure ? new Date(e.dateHeure) : null;
      return d && d.toISOString().slice(0, 10) === dateIso;
    });

    const recurring = eventsRecurring.filter((e) => e.jourSemaine === jourSemaine);

    // Si un devoir/partiel est prévu ce jour-là, on cache les événements récurrents.
    const hasExam = exact.some((e) => e.type === "DEVOIR" || e.type === "PARTIEL");

    const events = [...(hasExam ? [] : recurring), ...exact].sort(sortByStartTime);

    return {
      date: dateIso,
      jourSemaine,
      events,
    };
  });

  return c.json({ ok: true, weekStart: weekStart.toISOString().slice(0, 10), weekEnd: weekEnd.toISOString().slice(0, 10), data: result });
});

// ------------------------------
//     ACTION ADMIN
// ------------------------------
// Ajouter l'emploi du temps
app.post('/edt/add', zValidator('json', edtSchema), async (c) => {
  const edt = c.req.valid('json');
  const prisma = getPrismaForRequest(c);
  const rawDate = edt.dateHeure || edt.date;
  const parsedDate = rawDate ? new Date(rawDate) : null;

  // Vérification basique de présence de date ou de jour de semaine
  if (!parsedDate && !edt.jourSemaine) {
    return c.json({ ok: false, error: 'Veuillez indiquer soit une date précise (dateHeure), soit un jour de semaine (jourSemaine).' }, 400);
  }

  const candidate = {
    ...edt,
    dateHeure: parsedDate,
  };

  const conflict = await checkSchedulingConflicts(prisma, candidate);
  if (conflict) {
    return c.json({ ok: false, error: conflict.message, conflictWith: conflict.conflictWith }, 409);
  }

  try {
    const newEdt = await prisma.edtEvenement.create({
      data: {
        uuid: randomUUID(),
        type: edt.type,
        dateHeure: parsedDate,
        jourSemaine: edt.jourSemaine || null,
        heureDebut: edt.heureDebut ?? null,
        heureFin: edt.heureFin ?? null,
        dureeMinutes: edt.dureeMinutes ?? null,
        campusId: edt.campusId || null,
        semestreId: edt.semestreId || null,
        classeId: edt.classeId || null,
        salleId: edt.salleId || null,
        matiereId: edt.matiereId || null,
        professeurId: edt.professeurId || null,
      },
    });
    return c.json({ ok: true, data: newEdt });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la création en base de données" }, 500);
  }
});

// Modifier l'emploi du temps 
app.put('/edt/update/:id', zValidator('json', edtSchema), async (c) => {
  const edtId = c.req.param('id');
  const edt = c.req.valid('json');
  const prisma = getPrismaForRequest(c);
  const rawDate = edt.dateHeure || edt.date;
  const parsedDate = rawDate ? new Date(rawDate) : null;

  // Vérification basique de présence de date ou de jour de semaine
  if (!parsedDate && !edt.jourSemaine) {
    return c.json({ ok: false, error: 'Veuillez indiquer soit une date précise (dateHeure), soit un jour de semaine (jourSemaine).' }, 400);
  }

  const candidate = {
    ...edt,
    dateHeure: parsedDate,
  };

  const conflict = await checkSchedulingConflicts(prisma, candidate, edtId);
  if (conflict) {
    return c.json({ ok: false, error: conflict.message, conflictWith: conflict.conflictWith }, 409);
  }

  try {
    const updatedEdt = await prisma.edtEvenement.update({
      where: { uuid: edtId },
      data: {
        type: edt.type,
        dateHeure: parsedDate,
        jourSemaine: edt.jourSemaine || null,
        heureDebut: edt.heureDebut ?? null,
        heureFin: edt.heureFin ?? null,
        dureeMinutes: edt.dureeMinutes ?? null,
        campusId: edt.campusId || null,
        semestreId: edt.semestreId || null,
        classeId: edt.classeId || null,
        salleId: edt.salleId || null,
        matiereId: edt.matiereId || null,
        professeurId: edt.professeurId || null,
      },
    });
    return c.json({ ok: true, data: updatedEdt });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la mise à jour en base de données" }, 500);
  }
});

// Supprimer l'emploi du temps
app.delete('/edt/delete/:id', async (c) => {
  const edtId = c.req.param('id');
  const prisma = getPrismaForRequest(c);

  try {
    await prisma.edtEvenement.delete({
      where: { uuid: edtId },
    });
    return c.json({ ok: true, message: "Événement supprimé avec succès" });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la suppression en base de données" }, 500);
  }
});

// ----------------------------------------
//   AUTRES ENDPOINTS (ex: salles, campus)
// ----------------------------------------

// Lecture des salles
app.get('/salles', async (c) => {
  const prisma = getPrismaForRequest(c);
  const salles = await prisma.salle.findMany();
  return c.json({ ok: true, data: salles });
});

// Lecture des campus
app.get('/campus', async (c) => {
  const prisma = getPrismaForRequest(c);
  const campus = await prisma.campus.findMany();
  return c.json({ ok: true, data: campus });
});

// Lecture des matières
app.get('/matieres', async (c) => {
  const prisma = getPrismaForRequest(c);
  const matieres = await prisma.matiere.findMany();
  return c.json({ ok: true, data: matieres });
});

// --------------------------------
// ACTION ADMIN - GESTION DES PROFESSEURS
// --------------------------------
// lecture des professeurs
app.get('/professeurs', async (c) => {
  const prisma = getPrismaForRequest(c);
  const professeurs = await prisma.professeur.findMany();
  return c.json({ ok: true, data: professeurs });
});

// -------------------------------
//    ENDPOINTS DE AJOUT DE DONNÉES (ex: ajouter une salle, un campus, etc.)
// -------------------------------

// Ajouter une salle
app.post('/salles/add', zValidator('json', salleSchema), async (c) => {
  const { nom } = c.req.valid('json');
  const prisma = getPrismaForRequest(c);

  try {
    const newSalle = await prisma.salle.create({
      data: {
        uuid: randomUUID(),
        nom,
      },
    });
    return c.json({ ok: true, data: newSalle });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la création en base de données" }, 500);
  }
});

// Ajouter un campus
app.post('/campus/add', zValidator('json', salleSchema), async (c) => {
  const { nom } = c.req.valid('json');
  const prisma = getPrismaForRequest(c);

  try {
    const newCampus = await prisma.campus.create({
      data: {
        uuid: randomUUID(),
        nom,
      },
    });
    return c.json({ ok: true, data: newCampus });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la création en base de données" }, 500);
  }
});

// Ajouter un type de salle
app.post('/salles/types/add', zValidator('json', salleSchema), async (c) => {
  const { nom } = c.req.valid('json');
  const prisma = getPrismaForRequest(c);

  try {
    const newType = await prisma.salleType.create({
      data: {
        uuid: randomUUID(),
        nom,
      },
    });
    return c.json({ ok: true, data: newType });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la création en base de données" }, 500);
  }
});

// Ajouter un professeur
app.post('/professeurs/add', zValidator('json', salleSchema), async (c) => {
  const { nom } = c.req.valid('json');
  const prisma = getPrismaForRequest(c);

  try {
    const newProfesseur = await prisma.professeur.create({
      data: {
        uuid: randomUUID(),
        nom,
      },
    });
    return c.json({ ok: true, data: newProfesseur });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la création en base de données" }, 500);
  }
});

// Ajouter une matière
app.post('/matieres/add', zValidator('json', salleSchema), async (c) => {
  const { nom } = c.req.valid('json');
  const prisma = getPrismaForRequest(c);

  try {
    const newMatiere = await prisma.matiere.create({
      data: {
        uuid: randomUUID(),
        nom,
      },
    });
    return c.json({ ok: true, data: newMatiere });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la création en base de données" }, 500);
  }
});

// ---------------------
//  Modifier une salles
// ---------------------
app.put("/salle/put:id", zValidator("json", salleSchema), async(c) => {
  const id = c.req.valid("id");
  const prisma = getPrismaForRequest(c)

  try {
    const body = await prisma.salle.update({
      where: { uuid: id },
      data : {
        uuid: this.uuid,
        nom: this.nom,
      }
    })
    return c.json(body)
  } catch (error) {
    throw new Error("Update Room &Error : ", error);
  }
})

// DONNER ET GUIDE DE TEST POUR LES ENDPOINTS AJOUTÉS
// Pour tester les endpoints d'ajout, vous pouvez utiliser un outil comme Postman ou curl. Voici comment faire pour chaque endpoint :

// 1. Ajouter une salle
// Endpoint : POST /salles/add
// Body (JSON) : { "nom": "Salle A101" }

// 2. Ajouter un campus
// Endpoint : POST /campus/add
// Body (JSON) : { "nom": "Campus Principal" }

// 3. Ajouter un type de salle
// Endpoint : POST /salles/types/add
// Body (JSON) : { "nom": "Amphithéâtre" }

// 4. Ajouter un professeur
// Endpoint : POST /professeurs/add
// Body (JSON) : { "nom": "Dr. Dupont" }

// 5. Ajouter une matière
// Endpoint : POST /matieres/add
// Body (JSON) : { "nom": "Mathématiques" }

// Assurez-vous d'envoyer les requêtes avec le bon format JSON et de vérifier les réponses pour confirmer que les données ont été ajoutées correctement à la base de données. 


export { app };
