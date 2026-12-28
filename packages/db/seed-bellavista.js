const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const workspace = await prisma.workspace.findFirst();
  if (!workspace) return console.log('No workspace found');
  
  let brand = await prisma.brand.findFirst({ where: { workspaceId: workspace.id } });
  if (!brand) {
    brand = await prisma.brand.create({
      data: {
        workspaceId: workspace.id,
        name: 'Bellavista Trattoria',
        industry: 'Restaurant / Italian Dining',
        location: 'Mumbai, India',
        description: 'An authentic Italian dining experience in the heart of the city, serving wood-fired pizzas, fresh handmade pastas, and curated wines.',
        website: 'https://bellavista.example.com',
        tone: 'Warm, inviting, authentic, and passionate',
        ctaStyle: 'Direct and welcoming (e.g., Book your table today!)',
        targetAudience: 'Couples, families, and food enthusiasts looking for a premium dining experience.',
        language: 'en'
      }
    });
  } else {
    await prisma.brand.update({
      where: { id: brand.id },
      data: {
        name: 'Bellavista Trattoria',
        industry: 'Restaurant / Italian Dining',
        location: 'Mumbai, India',
        description: 'An authentic Italian dining experience in the heart of the city, serving wood-fired pizzas, fresh handmade pastas, and curated wines.',
        website: 'https://bellavista.example.com',
        tone: 'Warm, inviting, authentic, and passionate',
        ctaStyle: 'Direct and welcoming (e.g., Book your table today!)',
        targetAudience: 'Couples, families, and food enthusiasts looking for a premium dining experience.',
      }
    });
  }

  let knowledge = await prisma.brandKnowledge.findFirst({ where: { brandId: brand.id } });
  if (!knowledge) {
    await prisma.brandKnowledge.create({
      data: {
        brandId: brand.id,
        wordsToUse: ['authentic', 'handmade', 'wood-fired', 'fresh', 'premium', 'family'],
        wordsToAvoid: ['cheap', 'fast food', 'microwave', 'artificial'],
        brandRules: { exampleCopy: 'Join us for a taste of Italy right here in Mumbai.', targetLocations: 'Mumbai, India', customerSegments: 'Families, Couples, Foodies', customerProblems: 'Finding authentic Italian food, wanting a nice atmosphere for dates.' },
        services: [{ name: 'Dine-in Reservation', description: 'Table booking for couples and families.', targetAudience: 'Everyone' }],
        offers: [{ name: 'Weekend Special', description: '20% off all wood-fired pizzas on weekends.', value: '20% OFF' }]
      }
    });
  } else {
    await prisma.brandKnowledge.update({
      where: { id: knowledge.id },
      data: {
        wordsToUse: ['authentic', 'handmade', 'wood-fired', 'fresh', 'premium', 'family'],
        wordsToAvoid: ['cheap', 'fast food', 'microwave', 'artificial'],
        brandRules: { exampleCopy: 'Join us for a taste of Italy right here in Mumbai.', targetLocations: 'Mumbai, India', customerSegments: 'Families, Couples, Foodies', customerProblems: 'Finding authentic Italian food, wanting a nice atmosphere for dates.' },
        services: [{ name: 'Dine-in Reservation', description: 'Table booking for couples and families.', targetAudience: 'Everyone' }],
        offers: [{ name: 'Weekend Special', description: '20% off all wood-fired pizzas on weekends.', value: '20% OFF' }]
      }
    });
  }

  await prisma.product.deleteMany({ where: { brandId: brand.id } });
  await prisma.product.createMany({
    data: [
      { brandId: brand.id, name: 'Margherita Pizza', description: 'Classic wood-fired pizza with fresh mozzarella and basil.', price: '650.00', currency: 'INR' },
      { brandId: brand.id, name: 'Truffle Mushroom Pasta', description: 'Handmade pasta tossed in creamy truffle sauce.', price: '850.00', currency: 'INR' },
      { brandId: brand.id, name: 'Tiramisu', description: 'Traditional coffee-flavored Italian dessert.', price: '450.00', currency: 'INR' }
    ]
  });
  console.log('Successfully completed 100% Bellavista profile!');
}
main().catch(console.error).finally(() => prisma.$disconnect());
