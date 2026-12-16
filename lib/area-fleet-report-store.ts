import { prisma } from '@/lib/db';

export interface PublicAreaFleetReport {
  reportDate: string; // YYYY-MM-DD
  summary: string;
  species: string[];
  waterTemp: string | null;
  sourcesFrom: string | null;
  sourcesTo: string | null;
}

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

/** Latest stored area fleet summary, or null (also if the table doesn't exist yet). */
export async function getLatestAreaFleetReport(): Promise<PublicAreaFleetReport | null> {
  try {
    const row = await prisma.areaFleetReport.findFirst({ orderBy: { reportDate: 'desc' } });
    if (!row) return null;
    return {
      reportDate: iso(row.reportDate)!,
      summary: row.summary,
      species: row.species,
      waterTemp: row.waterTemp,
      sourcesFrom: iso(row.sourcesFrom),
      sourcesTo: iso(row.sourcesTo),
    };
  } catch (error) {
    console.error('Area fleet report unavailable:', error);
    return null;
  }
}
