export const dynamic = 'force-dynamic';
export const maxDuration = 60;

import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { caboToday, fetchFreshReports, fingerprint, summarizeReports } from '@/lib/area-fleet-reports';

/**
 * Daily "Fishing Reports Around Cabo" job (Vercel Cron, see vercel.json).
 * Auth: `Authorization: Bearer <CRON_SECRET>` (Vercel Cron sends this automatically).
 *
 * Fetches recent public area fleet reports, asks Gemini for a short general
 * summary and stores one row per day in "AreaFleetReport". If there are no fresh
 * reports, or nothing new since the last stored summary, nothing is written and
 * the site keeps showing the last summary with its date.
 */
function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const provided = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const a = Buffer.from(provided);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function run(request: Request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'CRON_SECRET is not configured' }, { status: 503 });
  }
  if (!authorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'GEMINI_API_KEY is not configured' }, { status: 503 });
  }

  try {
    const { items, errors } = await fetchFreshReports();
    if (errors.length) console.warn('Area fleet report source errors:', errors);
    if (!items.length) {
      return NextResponse.json({ ok: true, stored: false, reason: 'No fresh reports found', sourceErrors: errors });
    }

    const print = fingerprint(items);
    const latest = await prisma.areaFleetReport.findFirst({ orderBy: { reportDate: 'desc' } });
    if (latest?.sourceFingerprint === print) {
      return NextResponse.json({ ok: true, stored: false, reason: 'No new reports since the last summary', lastReportDate: latest.reportDate.toISOString().slice(0, 10) });
    }

    const result = await summarizeReports(items, apiKey);
    if (!result) {
      return NextResponse.json({ ok: true, stored: false, reason: 'No usable summary from the reports', sourceErrors: errors });
    }

    const dates = items.map((i) => i.publishedAt.toISOString().slice(0, 10)).sort();
    const reportDate = caboToday();
    const values = {
      summary: result.summary,
      species: result.species,
      waterTemp: result.waterTemp,
      sourceCount: items.length,
      sourcesFrom: new Date(`${dates[0]}T00:00:00Z`),
      sourcesTo: new Date(`${dates[dates.length - 1]}T00:00:00Z`),
      sourceFingerprint: print,
    };
    const saved = await prisma.areaFleetReport.upsert({
      where: { reportDate: new Date(`${reportDate}T00:00:00Z`) },
      create: { reportDate: new Date(`${reportDate}T00:00:00Z`), ...values },
      update: values,
    });

    return NextResponse.json({ ok: true, stored: true, id: saved.id, reportDate, summary: saved.summary, species: saved.species, sourceErrors: errors });
  } catch (error: any) {
    console.error('Area fleet report job failed:', error);
    return NextResponse.json({ ok: false, error: error?.message ?? 'Area fleet report failed' }, { status: 500 });
  }
}

export const GET = run;
export const POST = run;
