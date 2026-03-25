import { Hono } from "hono";
import { corsMiddleware } from "./middleware/cors.js";
import { registerApiRoutes } from "./routes/index.js";
import { dbPingHandler, debugEnvHandler, healthHandler } from "./controllers/health.js";

const app = new Hono();

app.onError((error, c) =>
  c.json(
    {
      ok: false,
      error: error.message || "Internal server error",
    },
    500,
  ),
);

app.use("*", corsMiddleware);

app.get("/health", healthHandler);
app.get("/db/ping", dbPingHandler);
app.get("/debug/env", debugEnvHandler);

app.get(
  "/",
  (c) =>
    c.html(`
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>API ESTIM</title>
    <style>
        body, html { margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; height: 100%; }
        body {
            background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
            display: flex;
            justify-content: center;
            align-items: center;
            color: #333;
        }
        .container {
            padding: 40px 50px;
            border-radius: 16px;
            text-align: center;
            max-width: 500px;
            border-top: 6px solid goldenrod;
        }
        h1 {
            margin: 0 0 10px 0;
            color: #111827;
            font-size: 2.5rem;
            letter-spacing: -1px;
        }
        p {
            line-height: 1.6;
            color: #6b7280;
            font-size: 1.1rem;
            margin-bottom: 20px;
        }
        a {
            display: inline-block;
            margin-top: 10px;
            padding: 12px 24px;
            background-color: #3b82f6;
            color: white;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            transition: background-color 0.2s, transform 0.1s;
            box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.3);
        }
        a:hover {
            background-color: #2563eb;
            transform: translateY(-2px);
        }
        .footer {
            margin-top: 30px;
            font-size: 0.9rem;
            color: #9ca3af;
        }
    </style>
</head>
<body>
    <div class="container">
      <img src="https://s6.imgcdn.dev/YSMdVK.png" alt="YSMdVK.png" border="0" />
        <h1>API ESTIM</h1>
        <p>
            Bienvenue sur l'API de gestion de la vie scolaire.<br>
            Utilisez les endpoints pour gérer les salles, les annonces et les emplois du temps.
        </p>
        <div class="footer">
            <p style="margin-bottom: 15px; font-size: 1rem;">Découvrez l'établissement ESTIM :</p>
            <a href="https://estim-app.netlify.app" target="_blank">Visiter le site officiel</a>
        </div>
    </div>
</body>
</html>
`),
);

registerApiRoutes(app);

export { app };
