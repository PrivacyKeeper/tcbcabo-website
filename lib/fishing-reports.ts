import { prisma } from '@/lib/db';
import { CHARTER_MEDIA_BUCKET, getSupabaseAdmin } from '@/lib/supabase-admin';

export interface PublicFishingReport {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  boatName: string | null;
  species: string[];
  catches: string | null;
  highlights: string | null;
  conditions: string | null;
  waterTemp: string | null;
  hotspots: string | null;
  images: { id: string; url: string; altText: string | null }[];
}

/** "TCB — 58' Viking Sportfisher" -> "TCB" */
export function shortBoatName(name: string): string {
  return name.split(/\s+[—–-]\s+/)[0].trim();
}

/**
 * Published crew-entered fishing reports, newest first. Photos in the private
 * charter-media bucket get 1-hour signed URLs; a photo that can't be signed is
 * left out rather than breaking the page.
 */
export async function getPublishedReports(limit = 30): Promise<PublicFishingReport[]> {
  const reports = await prisma.fishingReport.findMany({
    where: { published: true },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    take: limit,
    include: {
      boat: { select: { name: true } },
      images: { orderBy: { displayOrder: 'asc' } },
    },
  });

  let storage: ReturnType<typeof getSupabaseAdmin>['storage'] | null = null;
  try {
    if (reports.some((r) => r.images.length)) storage = getSupabaseAdmin().storage;
  } catch (error) {
    console.error('Fishing report photos unavailable:', error);
  }

  return Promise.all(
    reports.map(async (r) => {
      const images: PublicFishingReport['images'] = [];
      if (storage) {
        for (const image of r.images) {
          const { data, error } = await storage.from(CHARTER_MEDIA_BUCKET).createSignedUrl(image.storageKey, 3600);
          if (!error && data?.signedUrl) images.push({ id: image.id, url: data.signedUrl, altText: image.altText });
        }
      }
      return {
        id: r.id,
        title: r.title,
        date: r.date.toISOString().slice(0, 10),
        boatName: r.boat ? shortBoatName(r.boat.name) : null,
        species: r.species,
        catches: r.catches,
        highlights: r.highlights,
        conditions: r.conditions,
        waterTemp: r.waterTemp,
        hotspots: r.hotspots,
        images,
      };
    })
  );
}
