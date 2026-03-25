import { getPrismaForRequest } from "../db/worker.js";
import { randomUUID } from "node:crypto";
import { checkSchedulingConflicts, buildEventTimeInfo, getDayNameFromDate } from "../utils/schedule.js";

export const listEdt = async (c) => {
  const prisma = getPrismaForRequest(c);
  const edt = await prisma.edtEvenement.findMany();
  return c.json({ ok: true, data: edt });
};

export const listEdtWeek = async (c) => {
  const prisma = getPrismaForRequest(c);
  const dateParam = c.req.query("startDate") || c.req.query("date") || new Date().toISOString().slice(0, 10);
  const startDate = new Date(dateParam);
  if (Number.isNaN(startDate.getTime())) {
    return c.json({ ok: false, error: "La date fournie est invalide" }, 400);
  }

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

  const eventsWithDate = await prisma.edtEvenement.findMany({
    where: {
      dateHeure: {
        gte: weekStart,
        lte: weekEnd,
      },
    },
  });

  const eventsRecurring = await prisma.edtEvenement.findMany({
    where: {
      jourSemaine: {
        in: ["LUNDI", "MARDI", "MERCREDI", "JEUDI", "VENDREDI", "SAMEDI", "DIMANCHE"],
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

    const hasExam = exact.some((e) => e.type === "DEVOIR" || e.type === "PARTIEL");

    const events = [...(hasExam ? [] : recurring), ...exact].sort(sortByStartTime);

    return {
      date: dateIso,
      jourSemaine,
      events,
    };
  });

  return c.json({
    ok: true,
    weekStart: weekStart.toISOString().slice(0, 10),
    weekEnd: weekEnd.toISOString().slice(0, 10),
    data: result,
  });
};

export const addEdt = async (c) => {
  const edt = c.req.valid("json");
  const prisma = getPrismaForRequest(c);
  const rawDate = edt.dateHeure || edt.date;
  const parsedDate = rawDate ? new Date(rawDate) : null;

  if (!parsedDate && !edt.jourSemaine) {
    return c.json(
      { ok: false, error: "Veuillez indiquer soit une date précise (dateHeure), soit un jour de semaine (jourSemaine)." },
      400,
    );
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
};

export const updateEdt = async (c) => {
  const edtId = c.req.param("id");
  const edt = c.req.valid("json");
  const prisma = getPrismaForRequest(c);
  const rawDate = edt.dateHeure || edt.date;
  const parsedDate = rawDate ? new Date(rawDate) : null;

  if (!parsedDate && !edt.jourSemaine) {
    return c.json(
      { ok: false, error: "Veuillez indiquer soit une date précise (dateHeure), soit un jour de semaine (jourSemaine)." },
      400,
    );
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
};

export const deleteEdt = async (c) => {
  const edtId = c.req.param("id");
  const prisma = getPrismaForRequest(c);

  try {
    await prisma.edtEvenement.delete({ where: { uuid: edtId } });
    return c.json({ ok: true, message: "Événement supprimé avec succès" });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la suppression en base de données" }, 500);
  }
};
