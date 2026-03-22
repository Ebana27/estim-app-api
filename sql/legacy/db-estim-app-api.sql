CREATE TYPE "TypeEvenement" AS ENUM (
  'COURS',
  'DEVOIR',
  'PARTIEL'
);

CREATE TABLE "Campus" (
  "uuid" uuid PRIMARY KEY,
  "nom" varchar
);

CREATE TABLE "AnneeScolaire" (
  "uuid" uuid PRIMARY KEY,
  "nom" varchar,
  "est_actif" boolean
);

CREATE TABLE "Semestre" (
  "uuid" uuid PRIMARY KEY,
  "nom" varchar,
  "annee_id" uuid
);

CREATE TABLE "Filière" (
  "uuid" uuid PRIMARY KEY,
  "nom" varchar,
  "sigle" varchar
);

CREATE TABLE "Niveau" (
  "uuid" uuid PRIMARY KEY,
  "nom" varchar,
  "code" varchar
);

CREATE TABLE "Classe" (
  "uuid" uuid PRIMARY KEY,
  "nom" varchar,
  "filiere_id" uuid,
  "niveau_id" uuid,
  "campus_id" uuid
);

CREATE TABLE "Professeur" (
  "uuid" uuid PRIMARY KEY,
  "nom" varchar
);

CREATE TABLE "Salle" (
  "uuid" uuid PRIMARY KEY,
  "nom" varchar
);

CREATE TABLE "Matières" (
  "uuid" uuid PRIMARY KEY,
  "nom" varchar
);

CREATE TABLE "EDT_Table" (
  "uuid" uuid PRIMARY KEY,
  "date_heure" datetime,
  "duree_minutes" int,
  "type" "TypeEvenement",
  "campus_id" uuid,
  "semestre_id" uuid,
  "classe_id" uuid,
  "salle_id" uuid,
  "matiere_id" uuid,
  "professeur_id" uuid
);

CREATE TABLE "AD_Table" (
  "uuid" uuid PRIMARY KEY,
  "titre" varchar,
  "description" text,
  "image_url" varchar,
  "publish_at" datetime,
  "campus_id" uuid
);

ALTER TABLE "Semestre" ADD FOREIGN KEY ("annee_id") REFERENCES "AnneeScolaire" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Classe" ADD FOREIGN KEY ("filiere_id") REFERENCES "Filière" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Classe" ADD FOREIGN KEY ("niveau_id") REFERENCES "Niveau" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "Classe" ADD FOREIGN KEY ("campus_id") REFERENCES "Campus" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "EDT_Table" ADD FOREIGN KEY ("campus_id") REFERENCES "Campus" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "EDT_Table" ADD FOREIGN KEY ("semestre_id") REFERENCES "Semestre" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "EDT_Table" ADD FOREIGN KEY ("classe_id") REFERENCES "Classe" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "EDT_Table" ADD FOREIGN KEY ("salle_id") REFERENCES "Salle" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "EDT_Table" ADD FOREIGN KEY ("matiere_id") REFERENCES "Matières" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "EDT_Table" ADD FOREIGN KEY ("professeur_id") REFERENCES "Professeur" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "AD_Table" ADD FOREIGN KEY ("campus_id") REFERENCES "Campus" ("uuid") DEFERRABLE INITIALLY IMMEDIATE;
