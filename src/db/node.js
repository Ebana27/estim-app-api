import { PrismaPg } from "@prisma/adapter-pg";
import PrismaPkg from "@prisma/client";
import { Pool } from "pg";
import { loadLocalEnv } from "../env.js";

const { PrismaClient } = PrismaPkg;

let nodePrisma;
let nodePool;

export const getNodePrisma = () => {
  if (nodePrisma) {
    return nodePrisma;
  }

  loadLocalEnv();
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing for Node runtime");
  }

  nodePool = new Pool({ connectionString: databaseUrl });
  const adapter = new PrismaPg(nodePool);
  nodePrisma = new PrismaClient({ adapter });
  return nodePrisma;
};

export const closeNodePrisma = async () => {
  if (nodePrisma) {
    await nodePrisma.$disconnect();
    nodePrisma = undefined;
  }

  if (nodePool) {
    await nodePool.end();
    nodePool = undefined;
  }
};
