export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { TOURNAMENT_DATES_NOTE, slugify } from '@/lib/tournaments';
import {
  TournamentTableMissingError,
  createTournament,
  isCrew,
  listEntries,
  listTournaments,
  validateTournament,
} from '@/lib/tournament-store';

// Public: tournaments plus which of our boats are fishing each one.
export async function GET() {
  const { tournaments, source, tableReady } = await listTournaments();
  let entries = {};
  try {
    entries = await listEntries();
  } catch (error) {
    console.error('Tournament entries error:', error);
  }
  return NextResponse.json({ tournaments, entries, source, tableReady, note: TOURNAMENT_DATES_NOTE });
}

// Captain/admin: add a tournament.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!isCrew(session)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const year = typeof body?.startDate === 'string' ? body.startDate.slice(0, 4) : '';
    const slug = slugify(`${body?.name ?? ''} ${year}`);
    if (!slug) return NextResponse.json({ error: 'Tournament name is required' }, { status: 400 });

    const valid = validateTournament(body, slug);
    if (typeof valid === 'string') return NextResponse.json({ error: valid }, { status: 400 });

    const result = await createTournament(valid);
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: 409 });
    return NextResponse.json({ tournament: result.tournament }, { status: 201 });
  } catch (error) {
    if (error instanceof TournamentTableMissingError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error('Create tournament error:', error);
    return NextResponse.json({ error: 'Failed to add tournament' }, { status: 500 });
  }
}
