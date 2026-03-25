import { serve } from "@hono/node-server";
import { app } from "./app.js";
import { adminApp } from "./admin.js";
import { loadLocalEnv } from "./env.js";

const PORT = 3000;
const ADMIN_PORT = 3001;

loadLocalEnv();

serve(
  {
    fetch: (request) => app.fetch(request, { DATABASE_URL: process.env.DATABASE_URL }, {}),
    port: PORT,
  },
  (info) => {
    console.log(`API Hono lancée sur http://localhost:${info.port}`);
  },
);

adminApp.listen(ADMIN_PORT, () => {
  console.log(`Dashboard Admin lancé sur http://localhost:${ADMIN_PORT}/admin`);
});
