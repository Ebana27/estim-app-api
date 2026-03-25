import { getPrismaForRequest } from "../db/worker.js";
import { randomUUID } from "node:crypto";

export const listAds = async (c) => {
  const prisma = getPrismaForRequest(c);
  const annonces = await prisma.adAnnonce.findMany();
  return c.json({ ok: true, data: annonces });
};

export const addAd = async (c) => {
  const ad = c.req.valid("json");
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
        campusId: ad.campusId || null,
      },
    });
    return c.json({ ok: true, data: newAd });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la création en base de données" }, 500);
  }
};

export const updateAd = async (c) => {
  const adId = c.req.param("id");
  const ad = c.req.valid("json");
  const prisma = getPrismaForRequest(c);

  try {
    const updatedAd = await prisma.adAnnonce.update({
      where: { uuid: adId },
      data: {
        titre: ad.titre,
        description: ad.description,
        imageUrl: ad.imageUrl,
        campusId: ad.campusId || null,
      },
    });
    return c.json({ ok: true, data: updatedAd });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la mise à jour en base de données" }, 500);
  }
};

export const deleteAd = async (c) => {
  const adId = c.req.param("id");
  const prisma = getPrismaForRequest(c);

  try {
    await prisma.adAnnonce.delete({ where: { uuid: adId } });
    return c.json({ ok: true, message: "Annonce supprimée avec succès" });
  } catch (error) {
    console.error("Erreur Prisma:", error);
    return c.json({ ok: false, error: "Erreur lors de la suppression en base de données" }, 500);
  }
};
