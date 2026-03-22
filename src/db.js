import { neon } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import PrismaPkg from "@prisma/client";
import { Pool } from "pg";
import { loadLocalEnv } from "./env.js";

const { PrismaClient } = PrismaPkg;

let nodePrisma;
let nodePool;

function createWorkerPrisma(databaseUrl) {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing");
  }

  const sql = neon(databaseUrl);
  const adapter = new PrismaNeon(sql);
  return new PrismaClient({ adapter });
}

export function getNodePrisma() {
  loadLocalEnv();

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing");
  }

  if (!nodePrisma) {
    nodePool = new Pool({ connectionString: process.env.DATABASE_URL });
    const adapter = new PrismaPg(nodePool);
    nodePrisma = new PrismaClient({ adapter });
  }

  return nodePrisma;
}

export async function pingDatabase(options = {}) {
  const { databaseUrl, runtime = "node" } = options;

  if (runtime === "worker") {
    const workerPrisma = createWorkerPrisma(databaseUrl);
    try {
      await workerPrisma.$queryRaw`SELECT 1`;
      return;
    } finally {
      await workerPrisma.$disconnect();
    }
  }

  const prisma = getNodePrisma();
  await prisma.$queryRaw`SELECT 1`;
}

export async function closeNodePrisma() {
  if (nodePrisma) {
    await nodePrisma.$disconnect();
    nodePrisma = undefined;
  }

  if (nodePool) {
    await nodePool.end();
    nodePool = undefined;
  }
}

export function getPrismaForRequest(c) {
  const runtime = c.env ? "worker" : "node";
  if (runtime === "worker") {
    return createWorkerPrisma(c.env?.DATABASE_URL);
  }
  return getNodePrisma();
}
