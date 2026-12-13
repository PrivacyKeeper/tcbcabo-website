export const dynamic = 'force-dynamic';
export const maxDuration = 60;

import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { buildDailyConditionsReport } from '@/lib/daily-conditions';

/**
 * Daily conditions report job. Call once each morning from a scheduler.
 *
 * Auth (either header): `Authorization: Bearer <CRON_SECRET>` (Vercel Cron format)
 *                       or `x-cron-secret: <CRON_SECRET>`.
 *
 * Optional JSON body on POST: { "crewNotes": "..." } — captain/crew notes for
 * today's report. Send "" to clear. Omit to leave existing notes untouched.
 * The automated job itself never writes crew notes or catches.
 */
function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  const provided = bearer || request.headers.get('x-cron-secret') || '';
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

  let crewNotes: string | null | undefined;
  if (request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    if (typeof body?.crewNotes === 'string') crewNotes = body.crewNotes.trim() || null;
  }

  try {
    const report = await buildDailyConditionsReport();
    const { reportDate, ...fields } = report;
    const date = new Date(`${reportDate}T00:00:00Z`);
    const values = { ...fields, data: fields.data as object, source: 'Open-Meteo' };
    const notes = crewNotes === undefined ? {} : { crewNotes };

    const saved = await prisma.dailyConditionsReport.upsert({
      where: { reportDate: date },
      create: { reportDate: date, ...values, ...notes },
      update: { ...values, ...notes },
    });

    return NextResponse.json({ ok: true, id: saved.id, reportDate, summary: saved.summary, crewNotes: saved.crewNotes });
  } catch (error: any) {
    console.error('Daily report job failed:', error);
    return NextResponse.json({ ok: false, error: error?.message ?? 'Daily report failed' }, { status: 500 });
  }
}

export const GET = run;
export const POST = run;
