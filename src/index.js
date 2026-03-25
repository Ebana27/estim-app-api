import express from "express";
import formidable from "express-formidable";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { app } from "./app.js";
import { adminApp } from "./admin.js";
import { closeNodePrisma } from "./db/node.js";
import { loadLocalEnv } from "./env.js";

loadLocalEnv();

const port = Number(process.env.PORT || 3000);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const server = express();
server.use('/uploads', express.static(uploadDir));

// AdminJS runs only on the Node server (not on the Worker).
server.use(adminApp);

// Upload d'images (ou autres fichiers) vers /uploads
server.post('/upload', formidable({ uploadDir, keepExtensions: true }), (req, res) => {
  const file = req.files?.file || req.files?.image;
  if (!file) {
    return res.status(400).json({ ok: false, error: 'Aucun fichier reçu. Envoyez un fichier dans le champ "file" ou "image".' });
  }

  const filePath = file.filepath || file.path || file.file;
  if (!filePath) {
    return res.status(500).json({ ok: false, error: 'Impossible de localiser le fichier uploadé.' });
  }

  const fileName = path.basename(filePath);
  const url = `/uploads/${fileName}`;
  return res.json({ ok: true, url, name: fileName, size: file.size });
});

// Fallback all other routes to Hono.
server.use(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || `localhost:${port}`}`);
    const request = new Request(url, {
      method: req.method,
      headers: req.headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : req,
      duplex: "half",
    });

    const response = await app.fetch(
      request,
      { DATABASE_URL: process.env.DATABASE_URL },
      {},
    );

    res.status(response.status);
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });

    if (!response.body) {
      res.end();
      return;
    }

    Readable.fromWeb(response.body).pipe(res);
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message || "Internal server error" });
  }
});

const httpServer = server.listen(port, () => {
  console.log(`estim-app-api listening on http://localhost:${port}`);
  console.log(`admin dashboard on http://localhost:${port}/admin`);
});

const shutdown = async () => {
  httpServer.close(async () => {
    await closeNodePrisma();
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
