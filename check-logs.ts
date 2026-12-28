import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const reqs = await prisma.aIRequest.findMany({ orderBy: { createdAt: 'desc' }, take: 1, include: { response: true } });
  console.dir(reqs.map(r => ({
    id: r.id, 
    modelName: r.modelName,
    status: r.status,
    raw_keys: r.response?.raw ? Object.keys(r.response.raw) : []
  })), { depth: null });
}
main().finally(() => prisma.$disconnect());
