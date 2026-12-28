import { prisma } from '../lib/prisma.js';

export async function searchPlantGuides(query: string, category?: string) {
  const trimmed = query.trim();
  return prisma.plantSpeciesGuide.findMany({
    where: {
      AND: [
        category && category !== 'All plants' ? { category } : {},
        trimmed
          ? {
              OR: [
                { commonName: { contains: trimmed } },
                { scientificName: { contains: trimmed } },
                { category: { contains: trimmed } },
              ],
            }
          : {},
      ],
    },
    orderBy: { commonName: 'asc' },
    take: 25,
  });
}

export async function getPlantGuideBySlug(slug: string) {
  return prisma.plantSpeciesGuide.findUnique({ where: { slug } });
}
