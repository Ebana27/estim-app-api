import { zValidator } from "@hono/zod-validator";
import { salleSchema } from "../validators/schemas.js";
import { addProfesseur, listProfesseurs } from "../controllers/professeurs.js";

export const registerProfesseursRoutes = (app) => {
  app.get("/professeurs", listProfesseurs);
  app.post("/professeurs/add", zValidator("json", salleSchema), addProfesseur);
};
