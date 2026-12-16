export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { dateRange, isIsoDate } from '@/lib/tournaments';
import { getTournament, isCrew, markBoat, unmarkBoat } from '@/lib/tournament-store';

type Params = { params: { slug: string } };

async function checkBoat(boatId: unknown) {
  if (typeof boatId !== 'string' || !boatId) return null;
  return prisma.boat.findUnique({ where: { id: boatId }, select: { id: true, name: true } });
}

// Captain/admin: mark a boat as fishing this tournament and block those days.
export async function POST(request: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!isCrew(session)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const tournament = await getTournament(params.slug);
    if (!tournament) return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    const boat = await checkBoat(body?.boatId);
    if (!boat) return NextResponse.json({ error: 'Boat not found' }, { status: 400 });

    let dates: string[] | undefined;
    if (tournament.flexibleDays) {
      const window = new Set(dateRange(tournament.startDate, tournament.endDate));
      dates = Array.isArray(body?.dates) ? [...new Set<string>(body.dates.filter(isIsoDate))] : [];
      if (dates.length !== tournament.flexibleDays || dates.some((d) => !window.has(d))) {
        return NextResponse.json(
          { error: `Pick exactly ${tournament.flexibleDays} fishing days between ${tournament.startDate} and ${tournament.endDate}` },
          { status: 400 }
        );
      }
      await unmarkBoat(tournament.slug, boat.id); // replace any previous picks
    }

    const result = await markBoat(tournament, boat.id, dates);
    return NextResponse.json({ boat, result });
  } catch (error) {
    console.error('Mark tournament entry error:', error);
    return NextResponse.json({ error: 'Failed to mark boat for tournament' }, { status: 500 });
  }
}

// Captain/admin: unmark a boat; removes only the blocks this tournament created.
export async function DELETE(request: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!isCrew(session)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json().catch(() => ({}));
    const boat = await checkBoat(body?.boatId);
    if (!boat) return NextResponse.json({ error: 'Boat not found' }, { status: 400 });
    const result = await unmarkBoat(params.slug, boat.id);
    return NextResponse.json({ boat, result });
  } catch (error) {
    console.error('Unmark tournament entry error:', error);
    return NextResponse.json({ error: 'Failed to unmark boat' }, { status: 500 });
  }
}
