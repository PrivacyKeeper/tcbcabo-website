import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import {
  SEED_TOURNAMENTS,
  TOURNAMENT_MARKER,
  TOURNAMENT_MARKER_RE,
  TournamentRecord,
  blockDatesFor,
  isIsoDate,
  shortBoatName,
} from '@/lib/tournaments';

export class TournamentTableMissingError extends Error {
  constructor() {
    super(
      'The Tournament table has not been created yet. Run prisma/sql/tournaments.sql in the Supabase SQL editor to enable adding and editing tournaments.'
    );
  }
}

function isMissingTable(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === 'P2021' || error.code === 'P2022')
  );
}

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const toDate = (s: string | null) => (s ? new Date(`${s}T00:00:00Z`) : null);

type DbTournament = Awaited<ReturnType<typeof prisma.tournament.findFirst>>;

function fromDb(row: NonNullable<DbTournament>): TournamentRecord {
  return {
    slug: row.slug,
    name: row.name,
    organizer: row.organizer,
    location: row.location,
    startDate: iso(row.startDate)!,
    endDate: iso(row.endDate)!,
    fishingStart: iso(row.fishingStart),
    fishingEnd: iso(row.fishingEnd),
    flexibleDays: row.flexibleDays,
    description: row.description,
    sourceUrl: row.sourceUrl,
  };
}

function toDb(t: TournamentRecord) {
  return {
    slug: t.slug,
    name: t.name,
    organizer: t.organizer,
    location: t.location,
    startDate: toDate(t.startDate)!,
    endDate: toDate(t.endDate)!,
    fishingStart: toDate(t.fishingStart),
    fishingEnd: toDate(t.fishingEnd),
    flexibleDays: t.flexibleDays,
    description: t.description,
    sourceUrl: t.sourceUrl,
  };
}

const sortByDate = (a: TournamentRecord, b: TournamentRecord) =>
  a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name);

/**
 * Active tournaments. Uses the database table when it exists and has rows,
 * otherwise the built-in seed list.
 */
export async function listTournaments(): Promise<{
  tournaments: TournamentRecord[];
  source: 'database' | 'built-in';
  tableReady: boolean;
}> {
  try {
    const total = await prisma.tournament.count();
    if (total === 0) {
      return { tournaments: [...SEED_TOURNAMENTS].sort(sortByDate), source: 'built-in', tableReady: true };
    }
    const rows = await prisma.tournament.findMany({ where: { active: true } });
    return { tournaments: rows.map(fromDb).sort(sortByDate), source: 'database', tableReady: true };
  } catch (error) {
    if (!isMissingTable(error)) console.error('listTournaments error:', error);
    return { tournaments: [...SEED_TOURNAMENTS].sort(sortByDate), source: 'built-in', tableReady: false };
  }
}

export async function getTournament(slug: string): Promise<TournamentRecord | null> {
  const { tournaments } = await listTournaments();
  return tournaments.find((t) => t.slug === slug) ?? null;
}

/** Copies the built-in list into the table the first time someone edits. */
async function ensureSeeded() {
  try {
    const total = await prisma.tournament.count();
    if (total === 0) {
      await prisma.tournament.createMany({ data: SEED_TOURNAMENTS.map(toDb), skipDuplicates: true });
    }
  } catch (error) {
    if (isMissingTable(error)) throw new TournamentTableMissingError();
    throw error;
  }
}

export type TournamentInput = Omit<TournamentRecord, 'slug'> & { slug?: string };

/** Validates captain-entered tournament data. Returns an error message or the clean record. */
export function validateTournament(body: any, slug: string): TournamentRecord | string {
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  const name = str(body?.name);
  const location = str(body?.location);
  if (!name) return 'Tournament name is required';
  if (!location) return 'Location is required';
  if (!isIsoDate(body?.startDate) || !isIsoDate(body?.endDate)) return 'Start and end dates are required';
  if (body.endDate < body.startDate) return 'End date must be on or after the start date';

  const fishingStart = str(body?.fishingStart);
  const fishingEnd = str(body?.fishingEnd);
  if ((fishingStart && !isIsoDate(fishingStart)) || (fishingEnd && !isIsoDate(fishingEnd))) return 'Invalid fishing dates';
  if (!!fishingStart !== !!fishingEnd) return 'Enter both fishing-day dates or neither';
  if (fishingStart && fishingEnd) {
    if (fishingEnd < fishingStart) return 'Last fishing day must be on or after the first';
    if (fishingStart < body.startDate || fishingEnd > body.endDate) return 'Fishing days must fall within the event dates';
  }

  const flexibleRaw = body?.flexibleDays;
  const flexibleDays =
    flexibleRaw === null || flexibleRaw === undefined || flexibleRaw === '' ? null : Number(flexibleRaw);
  if (flexibleDays !== null && (!Number.isInteger(flexibleDays) || flexibleDays < 1 || flexibleDays > 31)) {
    return 'Flexible days must be a whole number between 1 and 31';
  }

  const sourceUrl = str(body?.sourceUrl);
  if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) return 'Source link must start with http:// or https://';

  return {
    slug,
    name,
    organizer: str(body?.organizer),
    location,
    startDate: body.startDate,
    endDate: body.endDate,
    fishingStart: flexibleDays ? null : fishingStart,
    fishingEnd: flexibleDays ? null : fishingEnd,
    flexibleDays,
    description: str(body?.description),
    sourceUrl,
  };
}

export async function createTournament(t: TournamentRecord) {
  await ensureSeeded();
  const existing = await prisma.tournament.findUnique({ where: { slug: t.slug } });
  if (existing) return { error: 'A tournament with that name and year already exists' } as const;
  const row = await prisma.tournament.create({ data: toDb(t) });
  return { tournament: fromDb(row) } as const;
}

export async function updateTournament(slug: string, t: TournamentRecord) {
  await ensureSeeded();
  const before = await prisma.tournament.findUnique({ where: { slug } });
  if (!before || !before.active) return { error: 'Tournament not found' } as const;
  const row = await prisma.tournament.update({ where: { slug }, data: { ...toDb(t), slug } });
  const updated = fromDb(row);

  // Dates changed: move every boat's tournament blocks to the new days.
  const prev = fromDb(before);
  const datesChanged = blockDatesFor(prev).join() !== blockDatesFor(updated).join() || prev.name !== updated.name;
  const resync: { boatId: string; result: MarkResult }[] = [];
  if (datesChanged && !updated.flexibleDays) {
    for (const boatId of await boatsMarkedFor(slug)) {
      await unmarkBoat(slug, boatId);
      resync.push({ boatId, result: await markBoat(updated, boatId) });
    }
  }
  return { tournament: updated, resync } as const;
}

/** Hides a tournament and releases every calendar block it created. */
export async function removeTournament(slug: string) {
  await ensureSeeded();
  const row = await prisma.tournament.findUnique({ where: { slug } });
  if (!row || !row.active) return { error: 'Tournament not found' } as const;
  for (const boatId of await boatsMarkedFor(slug)) await unmarkBoat(slug, boatId);
  await prisma.tournament.update({ where: { slug }, data: { active: false } });
  return { ok: true } as const;
}

// ---------------------------------------------------------------------------
// Boat entries. Stored as BlockedDate rows whose reason carries the
// "[tournament:<slug>]" marker, so the existing booking calendar blocks them.
// ---------------------------------------------------------------------------

const utc = (d: string) => new Date(`${d}T00:00:00Z`);
const WAS_RE = / \(was: (.*)\)$/;

export interface MarkResult {
  blocked: string[];
  adopted: string[];
  alreadyMarked: string[];
  skipped: { date: string; reason: string }[];
  pendingBookings: string[];
}

export async function markBoat(t: TournamentRecord, boatId: string, flexibleDates?: string[]): Promise<MarkResult> {
  const dates = t.flexibleDays ? [...new Set(flexibleDates ?? [])].sort() : blockDatesFor(t);
  const marker = TOURNAMENT_MARKER(t.slug);
  const label = `Tournament: ${t.name} ${marker}`;
  const result: MarkResult = { blocked: [], adopted: [], alreadyMarked: [], skipped: [], pendingBookings: [] };

  for (const date of dates) {
    const existing = await prisma.blockedDate.findFirst({ where: { boatId, date: utc(date) } });
    if (!existing) {
      await prisma.blockedDate.create({ data: { boatId, date: utc(date), reason: label } });
      result.blocked.push(date);
    } else if (existing.bookingId) {
      result.skipped.push({ date, reason: 'Confirmed booking on this day' });
    } else if (existing.reason?.includes(marker)) {
      result.alreadyMarked.push(date);
    } else if (existing.reason && TOURNAMENT_MARKER_RE.test(existing.reason)) {
      result.skipped.push({ date, reason: 'Already blocked for another tournament' });
    } else {
      // A manual blackout already covers the day: tag it, and restore it on unmark.
      const original = existing.reason ?? 'Blackout';
      await prisma.blockedDate.update({ where: { id: existing.id }, data: { reason: `${label} (was: ${original})` } });
      result.adopted.push(date);
    }
  }

  if (dates.length) {
    const bookings = await prisma.booking.findMany({
      where: {
        boatId,
        charterDate: { in: dates.map(utc) },
        depositPaid: false,
        status: { notIn: ['cancelled', 'canceled'] },
      },
      select: { charterDate: true },
    });
    result.pendingBookings = bookings.map((b) => b.charterDate.toISOString().slice(0, 10));
  }
  return result;
}

/** Removes only the blocks this tournament created; restores adopted manual blackouts. */
export async function unmarkBoat(slug: string, boatId: string): Promise<{ removed: number; restored: number }> {
  const marker = TOURNAMENT_MARKER(slug);
  const rows = await prisma.blockedDate.findMany({
    where: { boatId, bookingId: null, reason: { contains: marker } },
  });
  let removed = 0;
  let restored = 0;
  for (const row of rows) {
    const was = row.reason ? WAS_RE.exec(row.reason) : null;
    if (was) {
      await prisma.blockedDate.update({ where: { id: row.id }, data: { reason: was[1] } });
      restored++;
    } else {
      await prisma.blockedDate.delete({ where: { id: row.id } });
      removed++;
    }
  }
  return { removed, restored };
}

async function boatsMarkedFor(slug: string): Promise<string[]> {
  const rows = await prisma.blockedDate.findMany({
    where: { reason: { contains: TOURNAMENT_MARKER(slug) }, boatId: { not: null } },
    select: { boatId: true },
    distinct: ['boatId'],
  });
  return rows.map((r) => r.boatId!).filter(Boolean);
}

export interface BoatEntry {
  boatId: string;
  boatName: string;
  boatSlug: string;
  dates: string[];
}

/** slug -> boats fishing it (derived from tagged BlockedDate rows). */
export async function listEntries(): Promise<Record<string, BoatEntry[]>> {
  const rows = await prisma.blockedDate.findMany({
    where: { reason: { contains: '[tournament:' }, boatId: { not: null } },
    select: { date: true, reason: true, boat: { select: { id: true, name: true, slug: true } } },
    orderBy: { date: 'asc' },
  });
  const out: Record<string, BoatEntry[]> = {};
  for (const row of rows) {
    const slug = row.reason ? TOURNAMENT_MARKER_RE.exec(row.reason)?.[1] : null;
    if (!slug || !row.boat) continue;
    const list = (out[slug] ??= []);
    let entry = list.find((e) => e.boatId === row.boat!.id);
    if (!entry) {
      entry = { boatId: row.boat.id, boatName: shortBoatName(row.boat.name), boatSlug: row.boat.slug, dates: [] };
      list.push(entry);
    }
    entry.dates.push(row.date.toISOString().slice(0, 10));
  }
  return out;
}

export function isCrew(session: any): boolean {
  const role = String(session?.user?.role ?? '').toLowerCase();
  return role === 'captain' || role === 'admin';
}
