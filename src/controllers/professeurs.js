import { getPrismaForRequest } from "../db/worker.js";
import { randomUUID } from "node:crypto";

export const listProfesseurs = async (c) => {
  const prisma = getPrismaForRequest(c);
  const professeurs = await prisma.professeur.findMany();
  return c.json({ ok: true, data: professeurs });
};

export const addProfesseur = async (c) => {
  const { nom } = c.req.valid("json");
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
};
