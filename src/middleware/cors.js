import { cors } from "hono/cors";

export const corsMiddleware = cors({
  origin: [
    "http://localhost:3000",
    "http://localhost:3000/admin",
    "http://localhost:4000",
    "http://127.0.0.1:5173",
    "http://localhost:5500",
    "http://127.0.0.1:5500/index.html",
    "http://localhost:5173",
    "http://localhost:51212",
    "https://estim-app.netlify.app",
  ],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
});
