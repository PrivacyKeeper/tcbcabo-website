export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

/** Public: latest published daily conditions report (or null). */
export async function GET() {
  try {
    const report = await prisma.dailyConditionsReport.findFirst({
      where: { published: true },
      orderBy: { reportDate: 'desc' },
      select: {
        reportDate: true, title: true, summary: true, outlook: true, conditions: true,
        waterTemp: true, wind: true, seas: true, sunrise: true, sunset: true, tides: true,
        inSeason: true, laPazSummary: true, crewNotes: true, source: true, updatedAt: true,
      },
    });
    return NextResponse.json(report);
  } catch (error) {
    console.error('Conditions report error:', error);
    return NextResponse.json(null, { status: 200 });
  }
}
