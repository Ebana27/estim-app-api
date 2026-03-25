import { zValidator } from "@hono/zod-validator";
import { salleSchema } from "../validators/schemas.js";
import {
  addCampus,
  addMatiere,
  addSalle,
  addSalleType,
  listCampus,
  listMatieres,
  listSalles,
  updateSalle,
} from "../controllers/infra.js";

export const registerInfraRoutes = (app) => {
  app.get("/salles", listSalles);
  app.post("/salles/add", zValidator("json", salleSchema), addSalle);
  app.put("/salle/put/:id", zValidator("json", salleSchema), updateSalle);

  app.get("/campus", listCampus);
  app.post("/campus/add", zValidator("json", salleSchema), addCampus);

  app.post("/salles/types/add", zValidator("json", salleSchema), addSalleType);

  app.get("/matieres", listMatieres);
  app.post("/matieres/add", zValidator("json", salleSchema), addMatiere);
};
