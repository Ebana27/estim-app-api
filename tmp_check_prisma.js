import { getNodePrisma } from './src/db.js';

(async () => {
  const prisma = getNodePrisma();
  const keys = Object.keys(prisma);
  console.log('Prisma keys count:', keys.length);
  console.log(keys.filter((k) => /ad|Ad|Annonce/i.test(k)));
  console.log('adAnnonce fields type:', typeof prisma.adAnnonce.fields);
  console.log('adAnnonce fields keys:', Object.keys(prisma.adAnnonce.fields));
  console.log('adAnnonce fields entry:', prisma.adAnnonce.fields);
  await prisma.$disconnect();
})();
