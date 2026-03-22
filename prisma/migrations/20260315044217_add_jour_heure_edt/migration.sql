-- CreateEnum
CREATE TYPE "JourSemaine" AS ENUM ('LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI', 'DIMANCHE');

-- AlterTable
ALTER TABLE "EDT_Table" ADD COLUMN     "heure_debut" VARCHAR(10),
ADD COLUMN     "heure_fin" VARCHAR(10),
ADD COLUMN     "jour_semaine" "JourSemaine";
