import { neon } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import PrismaPkg from "@prisma/client";

const { PrismaClient } = PrismaPkg;

let workerPrisma;

const ensureProcessEnv = (databaseUrl) => {
  if (!globalThis.process) {
    globalThis.process = { env: {} };
  } else if (!globalThis.process.env) {
    globalThis.process.env = {};
  }

  globalThis.process.env.DATABASE_URL = databaseUrl;
};

export const getWorkerPrisma = (databaseUrl) => {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing");
  }

  ensureProcessEnv(databaseUrl);

  if (!workerPrisma) {
    const sql = neon(databaseUrl);
    const adapter = new PrismaNeon(sql);
    workerPrisma = new PrismaClient({ adapter });
  }

  return workerPrisma;
};

export const getPrismaForRequest = (c) => getWorkerPrisma(c.env?.DATABASE_URL);

export const pingDatabase = async (databaseUrl) => {
  const prisma = getWorkerPrisma(databaseUrl);
  await prisma.$queryRaw`SELECT 1`;
};
