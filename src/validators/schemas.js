import { z } from "zod";

export const salleSchema = z.object({
  nom: z.string().min(1).max(255),
});

export const adSchema = z.object({
  titre: z.string().min(1, "Le titre est requis").max(100),
  description: z.string().min(1).max(500).optional(),
  imageUrl: z.string().max(255).optional().nullable(),
  campusId: z.string().uuid().optional().nullable(),
});

export const edtSchema = z.object({
  type: z.enum(["COURS", "DEVOIR", "PARTIEL"]),
  date: z.string().optional(),
  dateHeure: z.string().optional(),
  jourSemaine: z
    .enum(["LUNDI", "MARDI", "MERCREDI", "JEUDI", "VENDREDI", "SAMEDI", "DIMANCHE"])
    .optional(),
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
