import { zValidator } from "@hono/zod-validator";
import { adSchema } from "../validators/schemas.js";
import { addAd, deleteAd, listAds, updateAd } from "../controllers/ads.js";

export const registerAdsRoutes = (app) => {
  app.get("/ad", listAds);
  app.post("/ad/add", zValidator("json", adSchema), addAd);
  app.put("/ad/update/:id", zValidator("json", adSchema), updateAd);
  app.delete("/ad/delete/:id", deleteAd);
};
