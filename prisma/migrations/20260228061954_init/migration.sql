-- CreateEnum
CREATE TYPE "TypeEvenement" AS ENUM ('COURS', 'DEVOIR', 'PARTIEL');

-- CreateTable
CREATE TABLE "Campus" (
    "uuid" UUID NOT NULL,
    "nom" VARCHAR(255),

    CONSTRAINT "Campus_pkey" PRIMARY KEY ("uuid")
);

-- CreateTable
CREATE TABLE "AnneeScolaire" (
    "uuid" UUID NOT NULL,
    "nom" VARCHAR(255),
    "est_actif" BOOLEAN,

    CONSTRAINT "AnneeScolaire_pkey" PRIMARY KEY ("uuid")
);

-- CreateTable
CREATE TABLE "Semestre" (
    "uuid" UUID NOT NULL,
    "nom" VARCHAR(255),
    "annee_id" UUID,

    CONSTRAINT "Semestre_pkey" PRIMARY KEY ("uuid")
);

-- CreateTable
CREATE TABLE "Filiere" (
    "uuid" UUID NOT NULL,
    "nom" VARCHAR(255),
    "sigle" VARCHAR(50),

    CONSTRAINT "Filiere_pkey" PRIMARY KEY ("uuid")
);

-- CreateTable
CREATE TABLE "Niveau" (
    "uuid" UUID NOT NULL,
    "nom" VARCHAR(255),
    "code" VARCHAR(50),

    CONSTRAINT "Niveau_pkey" PRIMARY KEY ("uuid")
);

-- CreateTable
CREATE TABLE "Classe" (
    "uuid" UUID NOT NULL,
    "nom" VARCHAR(255),
    "filiere_id" UUID,
    "niveau_id" UUID,
    "campus_id" UUID,

    CONSTRAINT "Classe_pkey" PRIMARY KEY ("uuid")
);

-- CreateTable
CREATE TABLE "Professeur" (
    "uuid" UUID NOT NULL,
    "nom" VARCHAR(255),

    CONSTRAINT "Professeur_pkey" PRIMARY KEY ("uuid")
);

-- CreateTable
CREATE TABLE "Salle" (
    "uuid" UUID NOT NULL,
    "nom" VARCHAR(255),

    CONSTRAINT "Salle_pkey" PRIMARY KEY ("uuid")
);

-- CreateTable
CREATE TABLE "Matieres" (
    "uuid" UUID NOT NULL,
    "nom" VARCHAR(255),

    CONSTRAINT "Matieres_pkey" PRIMARY KEY ("uuid")
);

-- CreateTable
CREATE TABLE "EDT_Table" (
    "uuid" UUID NOT NULL,
    "date_heure" TIMESTAMP(6),
    "duree_minutes" INTEGER,
    "type" "TypeEvenement",
    "campus_id" UUID,
    "semestre_id" UUID,
    "classe_id" UUID,
    "salle_id" UUID,
    "matiere_id" UUID,
    "professeur_id" UUID,

    CONSTRAINT "EDT_Table_pkey" PRIMARY KEY ("uuid")
);

-- CreateTable
CREATE TABLE "AD_Table" (
    "uuid" UUID NOT NULL,
    "titre" VARCHAR(255),
    "description" TEXT,
    "image_url" VARCHAR(255),
    "publish_at" TIMESTAMP(6),
    "campus_id" UUID,

    CONSTRAINT "AD_Table_pkey" PRIMARY KEY ("uuid")
);

-- AddForeignKey
ALTER TABLE "Semestre" ADD CONSTRAINT "Semestre_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeScolaire"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Classe" ADD CONSTRAINT "Classe_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Classe" ADD CONSTRAINT "Classe_niveau_id_fkey" FOREIGN KEY ("niveau_id") REFERENCES "Niveau"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Classe" ADD CONSTRAINT "Classe_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EDT_Table" ADD CONSTRAINT "EDT_Table_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EDT_Table" ADD CONSTRAINT "EDT_Table_semestre_id_fkey" FOREIGN KEY ("semestre_id") REFERENCES "Semestre"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EDT_Table" ADD CONSTRAINT "EDT_Table_classe_id_fkey" FOREIGN KEY ("classe_id") REFERENCES "Classe"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EDT_Table" ADD CONSTRAINT "EDT_Table_salle_id_fkey" FOREIGN KEY ("salle_id") REFERENCES "Salle"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EDT_Table" ADD CONSTRAINT "EDT_Table_matiere_id_fkey" FOREIGN KEY ("matiere_id") REFERENCES "Matieres"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EDT_Table" ADD CONSTRAINT "EDT_Table_professeur_id_fkey" FOREIGN KEY ("professeur_id") REFERENCES "Professeur"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AD_Table" ADD CONSTRAINT "AD_Table_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("uuid") ON DELETE SET NULL ON UPDATE CASCADE;
