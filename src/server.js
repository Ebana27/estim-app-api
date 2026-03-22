// server.js
import { serve } from '@hono/node-server';
import { app } from './app.js'; // Votre API Hono existante
import { adminApp } from './admin.js'; // Votre Dashboard créé à l'étape 1

const PORT = 3000;
const ADMIN_PORT = 3001;

// 1. Lancement de l'API Hono (Port 3000)
serve({
  fetch: app.fetch,
  port: PORT,
}, (info) => {
  console.log(`🚀 API Hono lancée sur http://localhost:${info.port}`);
});

// 2. Lancement du Dashboard Admin (Port 3001)
adminApp.listen(ADMIN_PORT, () => {
  console.log(`🖥️  Dashboard Admin lancé sur http://localhost:${ADMIN_PORT}/admin`);
});