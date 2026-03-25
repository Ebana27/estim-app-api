import { registerAdsRoutes } from "./ads.js";
import { registerEdtRoutes } from "./edt.js";
import { registerInfraRoutes } from "./infra.js";
import { registerProfesseursRoutes } from "./professeurs.js";

export const registerApiRoutes = (app) => {
  registerAdsRoutes(app);
  registerEdtRoutes(app);
  registerInfraRoutes(app);
  registerProfesseursRoutes(app);
};
