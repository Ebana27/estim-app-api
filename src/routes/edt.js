import { zValidator } from "@hono/zod-validator";
import { edtSchema } from "../validators/schemas.js";
import { addEdt, deleteEdt, listEdt, listEdtWeek, updateEdt } from "../controllers/edt.js";

export const registerEdtRoutes = (app) => {
  app.get("/edt", listEdt);
  app.get("/edt/week", listEdtWeek);
  app.post("/edt/add", zValidator("json", edtSchema), addEdt);
  app.put("/edt/update/:id", zValidator("json", edtSchema), updateEdt);
  app.delete("/edt/delete/:id", deleteEdt);
};
