// admin.js
import AdminJS from 'adminjs';
import AdminJSExpress from '@adminjs/express';
import { Database, Resource } from '@adminjs/prisma';
import express from 'express';
import session from 'express-session';
import { getNodePrisma } from "./db.js";
import PrismaPkg from "@prisma/client";
import { randomUUID } from "crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadLocalEnv } from "./env.js";

// 1. On enregistre l'adaptateur Prisma pour qu'AdminJS comprenne vos modèles
AdminJS.registerAdapter({ Database, Resource });

const prisma = getNodePrisma();
const { Prisma } = PrismaPkg;

const prismaModels = (Prisma?.dmmf?.datamodel?.models ?? []).map((model) => ({
  ...model,
  fields: (model.fields ?? []).map((field) => ({
    ...field,
    isId: field.name === "uuid",
    isReadOnly: field.isReadOnly ?? false,
  })),
}));
const getModel = (name) => prismaModels.find((model) => model.name === name);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const adminCssPath = path.join(__dirname, "admin.css");
const adminDashboardPath = path.join(__dirname, "admin-dashboard.js");

loadLocalEnv();
const ADMIN_USER = process.env.ADMIN_USER || "EstimAdmin";
const ADMIN_PASS = process.env.ADMIN_PASS || "i'm_@dmin2026_ESTIM";

const withUuid = (resource, options = {}) => {
  const model = resource?.model;
  const scalarFields = (model?.fields ?? [])
    .filter((field) => field.kind === "scalar")
    .map((field) => field.name);
  const hasNomField = scalarFields.includes("nom");
  const titleField =
    (scalarFields.includes("nom") && "nom") ||
    (scalarFields.includes("titre") && "titre") ||
    (scalarFields.includes("code") && "code") ||
    null;
  const listProps = titleField ? [titleField, "uuid"] : scalarFields;
  const titleProperty = titleField ? { [titleField]: { isTitle: true } } : {};

  return {
    resource,
    options: {
      listProperties: listProps,
      filterProperties: scalarFields,
      showProperties: scalarFields,
      editProperties: scalarFields.filter((field) => field !== "uuid"),
      ...options,
      properties: {
        ...(options.properties ?? {}),
        ...titleProperty,
        uuid: { isVisible: { list: true, filter: true, show: true, edit: false } },
      },
    },
  actions: {
    new: {
      before: async (request) => {
        if (hasNomField && request.payload) {
          const nom = String(request.payload.nom ?? "").trim();
          if (!nom) {
            throw new Error("Le champ 'nom' est obligatoire.");
          }
        }
        if (request.payload && !request.payload.uuid) {
          return {
            ...request,
            payload: { ...request.payload, uuid: randomUUID() },
          };
        }
        return request;
      },
    },
    edit: {
      before: async (request) => {
        if (hasNomField && request.payload && Object.prototype.hasOwnProperty.call(request.payload, "nom")) {
          const nom = String(request.payload.nom ?? "").trim();
          if (!nom) {
            throw new Error("Le champ 'nom' est obligatoire.");
          }
        }
        if (request.payload && Object.prototype.hasOwnProperty.call(request.payload, "uuid")) {
          const { uuid, ...rest } = request.payload;
          return { ...request, payload: rest };
        }
        return request;
      },
    },
  },
  };
};

// 2. Configuration des ressources (Vos tables)
// J'ai repris tous vos modèles du schema Prisma
const resources = [
  withUuid({ model: getModel("Campus"), client: prisma }, { navigation: { name: 'Infrastructure', icon: 'School' } }),
  withUuid({ model: getModel("Salle"), client: prisma }, { navigation: { name: 'Infrastructure', icon: 'Home' } }),

  withUuid({ model: getModel("AnneeScolaire"), client: prisma }, { navigation: { name: 'Pédagogie', icon: 'Calendar' } }),
  withUuid({ model: getModel("Semestre"), client: prisma }, { navigation: { name: 'Pédagogie', icon: 'Calendar' } }),
  withUuid({ model: getModel("Filiere"), client: prisma }, { navigation: { name: 'Pédagogie', icon: 'Book' } }),
  withUuid({ model: getModel("Niveau"), client: prisma }, { navigation: { name: 'Pédagogie', icon: 'Layers' } }),
  withUuid({ model: getModel("Classe"), client: prisma }, {
    navigation: { name: 'Pédagogie', icon: 'Users' },
    properties: {
      filiereId: { reference: "Filiere" },
      niveauId: { reference: "Niveau" },
      campusId: { reference: "Campus" },
    },
  }),

  withUuid({ model: getModel("Professeur"), client: prisma }, { navigation: { name: 'Vie Scolaire', icon: 'User' } }),
  withUuid({ model: getModel("Matiere"), client: prisma }, { navigation: { name: 'Vie Scolaire', icon: 'Clipboard' } }),

  withUuid({ model: getModel("EdtEvenement"), client: prisma }, {
    navigation: { name: 'Planning', icon: 'Schedule' },
    properties: {
      campusId: { reference: "Campus" },
      semestreId: { reference: "Semestre" },
      classeId: { reference: "Classe" },
      salleId: { reference: "Salle" },
      matiereId: { reference: "Matiere" },
      professeurId: { reference: "Professeur" },
      // Gestion du jour de la semaine + heures (sélecteurs + saisies)
      jourSemaine: {
        availableValues: [
          { value: 'LUNDI', label: 'Lundi' },
          { value: 'MARDI', label: 'Mardi' },
          { value: 'MERCREDI', label: 'Mercredi' },
          { value: 'JEUDI', label: 'Jeudi' },
          { value: 'VENDREDI', label: 'Vendredi' },
          { value: 'SAMEDI', label: 'Samedi' },
          { value: 'DIMANCHE', label: 'Dimanche' },
        ],
      },
      heureDebut: { type: 'string' },
      heureFin: { type: 'string' },
      // Configuration de l'Enum pour le type d'événement
      type: {
        availableValues: [
          { value: 'COURS', label: 'Cours' },
          { value: 'DEVOIR', label: 'Devoir' },
          { value: 'PARTIEL', label: 'Partiel' },
        ]
      }
    },
    listProperties: ["dateHeure", "jourSemaine", "heureDebut", "heureFin", "type", "classeId", "salleId", "matiereId", "professeurId"],
    showProperties: ["uuid", "dateHeure", "jourSemaine", "heureDebut", "heureFin", "dureeMinutes", "type", "campusId", "semestreId", "classeId", "salleId", "matiereId", "professeurId"],
    editProperties: ["dateHeure", "jourSemaine", "heureDebut", "heureFin", "dureeMinutes", "type", "campusId", "semestreId", "classeId", "salleId", "matiereId", "professeurId"],
  }),
  withUuid({ model: getModel("AdAnnonce"), client: prisma }, {
    navigation: { name: 'Communication', icon: 'MessageCircle' },
    properties: {
      imagePath: {
        label: 'Image (upload via /upload)',
        type: 'string',
      },
    },
    listProperties: ['titre', 'imagePath', 'publishAt'],
    showProperties: ['uuid', 'titre', 'description', 'imagePath', 'publishAt', 'campusId'],
    editProperties: ['titre', 'description', 'imagePath', 'campusId'],
  }),
];

// 3. Instance AdminJS
const admin = new AdminJS({
  rootPath: '/admin',
  resources: resources,
  assets: {
    styles: [adminCssPath],
  },
  branding: {
    companyName: 'ESTIM Admin',
    logo: 'https://s6.imgcdn.dev/YSMdVK.png',
    favicon: 'https://s6.imgcdn.dev/YSMdVK.png',
    softwareBrothers: false, // Masque le logo par défaut
  },
});

// 4. Création de l'app Express dédiée à l'admin
const adminApp = express();

// Nécessaire pour la session (connexion)
adminApp.use(session({
  secret: 'votre-secret-tres-complique-a-changer', // A changer en production !
  resave: false,
  saveUninitialized: true,
}));

// On génère le routeur
const router = AdminJSExpress.buildAuthenticatedRouter(
  admin,
  {
    authenticate: async (email, password) => {
      if (email === ADMIN_USER && password === ADMIN_PASS) {
        return { email: ADMIN_USER };
      }
      return null;
    },
    cookiePassword: process.env.ADMIN_COOKIE_SECRET || "estim_admin_cookie_secret_2026",
  },
  null,
  {
    resave: false,
    saveUninitialized: false,
    secret: process.env.ADMIN_COOKIE_SECRET || "estim_admin_cookie_secret_2026",
  }
);
adminApp.use(admin.options.rootPath, router);

export { adminApp, admin };










