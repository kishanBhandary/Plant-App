import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const guides = [
  {
    slug: 'monstera-deliciosa',
    commonName: 'Monstera',
    scientificName: 'Monstera deliciosa',
    category: 'Indoor Plants',
    wateringFrequencyDays: 7,
    sunlight: 'Bright, indirect light',
    soilType: 'Chunky, well-draining aroid mix',
    fertilizingFrequency: 'Monthly in spring and summer',
    careSummary: 'Allow the top 2 inches of soil to dry between waterings. Wipe leaves occasionally to keep pores clear.',
  },
  {
    slug: 'fiddle-leaf-fig',
    commonName: 'Fiddle Leaf Fig',
    scientificName: 'Ficus lyrata',
    category: 'Indoor Plants',
    wateringFrequencyDays: 10,
    sunlight: 'Bright, filtered sunlight',
    soilType: 'Well-draining peat and perlite mix',
    fertilizingFrequency: 'Every 4 weeks during growing season',
    careSummary: 'Avoid cold drafts and sudden moves. Water thoroughly when the top 2-3 inches feel dry.',
  },
  {
    slug: 'snake-plant',
    commonName: 'Snake Plant',
    scientificName: 'Dracaena trifasciata',
    category: 'Indoor Plants',
    wateringFrequencyDays: 14,
    sunlight: 'Low to bright indirect light',
    soilType: 'Sandy, fast-draining succulent mix',
    fertilizingFrequency: 'Twice a year in spring and mid-summer',
    careSummary: 'Drought-tolerant and resilient. Overwatering is the main risk—let soil dry completely.',
  },
  {
    slug: 'echeveria',
    commonName: 'Echeveria',
    scientificName: 'Echeveria elegans',
    category: 'Succulents',
    wateringFrequencyDays: 14,
    sunlight: 'Full sun to bright direct light',
    soilType: 'Gritty cactus and succulent soil',
    fertilizingFrequency: 'Once in spring with diluted succulent feed',
    careSummary: 'Water at the soil base using the soak-and-dry method; avoid water pooling in the rosette.',
  },
  {
    slug: 'basil',
    commonName: 'Sweet Basil',
    scientificName: 'Ocimum basilicum',
    category: 'Herbs',
    wateringFrequencyDays: 2,
    sunlight: '6+ hours of direct sunlight',
    soilType: 'Rich, moist, well-draining potting mix',
    fertilizingFrequency: 'Every 2-3 weeks with balanced liquid herb feed',
    careSummary: 'Pinch off flower buds and top leaf pairs regularly to encourage bushy growth.',
  },
  {
    slug: 'peace-lily',
    commonName: 'Peace Lily',
    scientificName: 'Spathiphyllum wallisii',
    category: 'Flowering Plants',
    wateringFrequencyDays: 5,
    sunlight: 'Medium to bright indirect light',
    soilType: 'Moisture-retentive, airy potting mix',
    fertilizingFrequency: 'Every 6 weeks in spring and summer',
    careSummary: 'Leaves droop slightly when thirsty and perk back up quickly after watering.',
  },
  {
    slug: 'cherry-tomato',
    commonName: 'Cherry Tomato',
    scientificName: 'Solanum lycopersicum',
    category: 'Vegetables',
    wateringFrequencyDays: 2,
    sunlight: 'Full sun (6-8 hours daily)',
    soilType: 'Nutrient-rich, loamy compost mix',
    fertilizingFrequency: 'Every 1-2 weeks once flowering begins',
    careSummary: 'Keep watering consistent to prevent blossom-end rot and support with stakes or cages.',
  },
  {
    slug: 'olive-tree',
    commonName: 'Olive Tree',
    scientificName: 'Olea europaea',
    category: 'Trees',
    wateringFrequencyDays: 10,
    sunlight: 'Full, direct sunlight',
    soilType: 'Sandy, alkaline, fast-draining soil',
    fertilizingFrequency: 'Monthly in spring and summer',
    careSummary: 'Prefers warm, airy spots and dislikes soggy roots. Prune lightly in late spring.',
  },
];

async function main() {
  for (const guide of guides) {
    await prisma.plantSpeciesGuide.upsert({
      where: { slug: guide.slug },
      update: guide,
      create: guide,
    });
  }
  console.log(`Seeded ${guides.length} plant care guides.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
