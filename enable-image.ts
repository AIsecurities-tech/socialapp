import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  await prisma.featureFlag.upsert({
    where: { key: "client.image_generation" },
    update: { isEnabled: true },
    create: { key: "client.image_generation", description: "Enable image generation", isEnabled: true },
  });
  console.log("Image generation flag enabled.");
}
main().finally(() => prisma.$disconnect());
