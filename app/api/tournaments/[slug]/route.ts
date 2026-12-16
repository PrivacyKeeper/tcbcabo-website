export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  TournamentTableMissingError,
  isCrew,
  removeTournament,
  updateTournament,
  validateTournament,
} from '@/lib/tournament-store';

type Params = { params: { slug: string } };

function failure(error: unknown, fallback: string) {
  if (error instanceof TournamentTableMissingError) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  console.error(fallback, error);
  return NextResponse.json({ error: fallback }, { status: 500 });
}

// Captain/admin: edit a tournament (boat calendar blocks follow date changes).
export async function PATCH(request: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!isCrew(session)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const valid = validateTournament(await request.json(), params.slug);
    if (typeof valid === 'string') return NextResponse.json({ error: valid }, { status: 400 });
    const result = await updateTournament(params.slug, valid);
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: 404 });
    return NextResponse.json(result);
  } catch (error) {
    return failure(error, 'Failed to update tournament');
  }
}

// Captain/admin: remove a tournament and release its calendar blocks.
export async function DELETE(_request: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!isCrew(session)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const result = await removeTournament(params.slug);
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: 404 });
    return NextResponse.json(result);
  } catch (error) {
    return failure(error, 'Failed to remove tournament');
  }
}
