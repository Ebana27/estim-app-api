import { getPrismaForRequest } from "../db/worker.js";
import { randomUUID } from "node:crypto";

export const listSalles = async (c) => {
  const prisma = getPrismaForRequest(c);
  const salles = await prisma.salle.findMany();
  return c.json({ ok: true, data: salles });
};

export const addSalle = async (c) => {
  const { nom } = c.req.valid("json");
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
};

export const updateSalle = async (c) => {
  const id = c.req.param("id");
  const { nom } = c.req.valid("json");
  const prisma = getPrismaForRequest(c);

  try {
    const body = await prisma.salle.update({
      where: { uuid: id },
      data: {
        nom,
      },
    });
    return c.json({ ok: true, data: body });
  } catch (error) {
    console.error("Erreur Update Room:", error);
    return c.json({ ok: false, error: error.message }, 500);
  }
};

export const listCampus = async (c) => {
  const prisma = getPrismaForRequest(c);
  const campus = await prisma.campus.findMany();
  return c.json({ ok: true, data: campus });
};

export const addCampus = async (c) => {
  const { nom } = c.req.valid("json");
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
};

export const addSalleType = async (c) => {
  const { nom } = c.req.valid("json");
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
};

export const listMatieres = async (c) => {
  const prisma = getPrismaForRequest(c);
  const matieres = await prisma.matiere.findMany();
  return c.json({ ok: true, data: matieres });
};

export const addMatiere = async (c) => {
  const { nom } = c.req.valid("json");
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
};
