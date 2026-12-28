import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Locating Bellavista Trattoria...");
  
  const user = await prisma.user.findUnique({
    where: { email: "owner@bellavista.test" },
    include: {
      memberships: {
        include: {
          workspace: {
            include: {
              brands: {
                include: {
                  knowledge: true
                }
              }
            }
          }
        }
      }
    }
  });

  if (!user || !user.memberships.length || !user.memberships[0].workspace.brands.length) {
    console.error("Could not find Bellavista Trattoria workspace/brand.");
    return;
  }

  const brand = user.memberships[0].workspace.brands[0];

  console.log(`Updating Brand ${brand.name}...`);
  await prisma.brand.update({
    where: { id: brand.id },
    data: {
      website: "https://bellavistatrattoria.test",
      instagramUrl: "https://instagram.com/bellavistatrattoria",
      industry: "Restaurant",
      location: "Austin, TX",
      description: "Family-run Italian trattoria known for wood-fired pizza and weekend specials. We use only the freshest locally sourced ingredients.",
      tone: "warm and inviting",
      targetAudience: "Local families, foodies, and couples looking for a romantic dinner or casual weekend lunch.",
      ctaStyle: "Friendly, welcoming, encouraging reservations or walk-ins.",
      language: "en",
      logoUrl: "https://example.com/bellavista-logo.png",
      colors: { primary: "#d97706", secondary: "#11132f", accent: "#f8fafc" },
    }
  });

  console.log(`Updating BrandKnowledge for ${brand.name}...`);
  const knowledge = brand.knowledge;
  if (knowledge) {
    await prisma.brandKnowledge.update({
      where: { id: knowledge.id },
      data: {
        products: [
          { name: "Wood-Fired Margherita Pizza", description: "Classic margherita with fresh basil, mozzarella, and San Marzano tomatoes.", price: "18" },
          { name: "Truffle Mushroom Risotto", description: "Creamy arborio rice with wild mushrooms and truffle oil.", price: "24" }
        ],
        services: [
          { name: "Private Dining", description: "Exclusive room for private parties up to 20 people.", price: "Contact for pricing" },
          { name: "Catering", description: "Authentic Italian catering for events and weddings.", price: "Varies" }
        ],
        brandRules: [
          "Always mention we are family-owned.",
          "Highlight our wood-fired oven.",
          "Never use overly formal or stiff language."
        ],
        wordsToUse: ["local", "family", "authentic", "fresh", "wood-fired", "handmade"],
        wordsToAvoid: ["cheap", "fast food", "discount", "processed"],
        competitors: [
          { name: "Olive Garden", description: "Corporate chain, lacking authenticity" },
          { name: "Luigi's Pizza", description: "Local pizzeria, but no sit-down dining experience" }
        ],
        offers: [
          { name: "Family Sunday", description: "Kids eat free on Sundays with purchase of two adult entrees." },
          { name: "Happy Hour", description: "Half-price appetizers from 4pm - 6pm on weekdays." }
        ],
        faqs: [
          { question: "Do you take reservations?", answer: "Yes, we accept reservations online and over the phone." },
          { question: "Do you have vegan options?", answer: "We offer several vegan pasta dishes and a vegan pizza." }
        ],
        approvedPosts: []
      }
    });
  } else {
    console.error("No knowledge record found for brand.");
  }

  console.log("Successfully completed 100% of the business profile.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
