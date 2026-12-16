/**
 * Cabo San Lucas / Los Cabos area fishing tournaments.
 *
 * SEED_TOURNAMENTS is the built-in list (2027 dates per the organizers' sites,
 * checked Dec 2026). It is shown when the `Tournament` table does not exist yet
 * or is empty. Entry fees and prizes are intentionally not listed.
 */

export interface TournamentRecord {
  slug: string;
  name: string;
  organizer: string | null;
  location: string;
  startDate: string; // YYYY-MM-DD (event window, incl. registration/awards)
  endDate: string;
  fishingStart: string | null; // lines-in-the-water days
  fishingEnd: string | null;
  /** For "fish any N days in the window" formats (e.g. Mag Bay Mania). */
  flexibleDays: number | null;
  description: string | null;
  sourceUrl: string | null;
}

export const TOURNAMENT_DATES_NOTE =
  'Dates per organizers — confirm with the tournament before booking.';

export const SEED_TOURNAMENTS: TournamentRecord[] = [
  {
    slug: 'pelagic-triple-crown-2027',
    name: 'Pelagic Triple Crown of Fishing',
    organizer: 'Pelagic Tournaments',
    location: 'Cabo San Lucas',
    startDate: '2027-06-10',
    endDate: '2027-06-13',
    fishingStart: '2027-06-11',
    fishingEnd: '2027-06-12',
    flexibleDays: null,
    description: 'Billfish (release), tuna, dorado and wahoo divisions.',
    sourceUrl: 'https://pelagictournaments.com/pages/2027-cabo-br-triple-crown-of-fishing-1',
  },
  {
    slug: 'stars-and-stripes-2027',
    name: 'Stars & Stripes',
    organizer: 'Stars & Stripes Children’s Foundation',
    location: 'Hilton Los Cabos',
    startDate: '2027-06-24',
    endDate: '2027-06-27',
    fishingStart: null,
    fishingEnd: null,
    flexibleDays: null,
    description: 'Charity event combining offshore fishing, golf and social events. 30th anniversary edition.',
    sourceUrl: 'https://starsandstripeschildrensfoundation.org/event/stars-stripes-2027/',
  },
  {
    slug: 'bisbees-east-cape-offshore-2027',
    name: 'Bisbee’s East Cape Offshore',
    organizer: 'Bisbee’s',
    location: 'Buenavista, East Cape',
    startDate: '2027-08-03',
    endDate: '2027-08-07',
    fishingStart: '2027-08-04',
    fishingEnd: '2027-08-06',
    flexibleDays: null,
    description: 'Marlin, tuna and dorado tournament on the East Cape.',
    sourceUrl: 'https://bisbees.com/tournaments',
  },
  {
    slug: 'los-cabos-billfish-2027',
    name: 'Los Cabos Billfish Tournament',
    organizer: 'Playa Grande Resort',
    location: 'Cabo San Lucas',
    startDate: '2027-10-14',
    endDate: '2027-10-18',
    fishingStart: '2027-10-15',
    fishingEnd: '2027-10-17',
    flexibleDays: null,
    description: 'Marlin by weight or release points, plus tuna, wahoo and dorado.',
    sourceUrl: 'https://www.marlinmag.com/tournaments/los-cabos-billfish-tournament/',
  },
  {
    slug: 'bisbees-los-cabos-offshore-2027',
    name: 'Bisbee’s Los Cabos Offshore',
    organizer: 'Bisbee’s',
    location: 'Cabo San Lucas',
    startDate: '2027-10-19',
    endDate: '2027-10-23',
    fishingStart: '2027-10-20',
    fishingEnd: '2027-10-22',
    flexibleDays: null,
    description: 'The “Little Bisbee’s,” held the week before the Black & Blue.',
    sourceUrl: 'https://bisbees.com/tournaments',
  },
  {
    slug: 'bisbees-black-and-blue-2027',
    name: 'Bisbee’s Black & Blue',
    organizer: 'Bisbee’s',
    location: 'Cabo San Lucas',
    startDate: '2027-10-26',
    endDate: '2027-10-30',
    fishingStart: '2027-10-27',
    fishingEnd: '2027-10-29',
    flexibleDays: null,
    description: 'Bisbee’s flagship black and blue marlin tournament.',
    sourceUrl: 'https://bisbees.com/tournaments',
  },
  {
    slug: 'los-cabos-tuna-jackpot-2027',
    name: 'Los Cabos Tuna Jackpot',
    organizer: 'Western Outdoor News',
    location: 'Cabo San Lucas',
    startDate: '2027-11-03',
    endDate: '2027-11-06',
    fishingStart: '2027-11-04',
    fishingEnd: '2027-11-05',
    flexibleDays: null,
    description: 'Two-day tuna tournament.',
    sourceUrl: 'https://www.loscabostunajackpot.com/',
  },
  {
    slug: 'bisbees-mag-bay-mania-2027',
    name: 'Bisbee’s Mag Bay Mania',
    organizer: 'Bisbee’s',
    location: 'Magdalena Bay, Baja California Sur',
    startDate: '2027-11-01',
    endDate: '2027-11-30',
    fishingStart: null,
    fishingEnd: null,
    flexibleDays: 3,
    description: 'Release-only billfish tournament. Teams fish any 3 days during November.',
    sourceUrl: 'https://bisbees.com/tournaments',
  },
];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Inclusive list of YYYY-MM-DD dates. */
export function dateRange(start: string, end: string): string[] {
  const out: string[] = [];
  const cur = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (cur <= last && out.length < 400) {
    out.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}

/** Days a boat is blocked when marked as fishing (fixed-date tournaments only). */
export function blockDatesFor(t: TournamentRecord): string[] {
  if (t.flexibleDays) return [];
  return dateRange(t.fishingStart ?? t.startDate, t.fishingEnd ?? t.endDate);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export const TOURNAMENT_MARKER = (slug: string) => `[tournament:${slug}]`;
export const TOURNAMENT_MARKER_RE = /\[tournament:([a-z0-9-]+)\]/;

/** "TCB — 58' Viking Sportfisher" -> "TCB" */
export function shortBoatName(name: string): string {
  return name.split(/\s+[—–-]\s+/)[0].trim();
}

export function formatDateRange(start: string, end: string): string {
  const s = new Date(`${start}T12:00:00Z`);
  const e = new Date(`${end}T12:00:00Z`);
  const md = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const year = e.getUTCFullYear();
  if (start === end) return `${md(s)}, ${year}`;
  if (s.getUTCMonth() === e.getUTCMonth()) return `${md(s)}–${e.getUTCDate()}, ${year}`;
  return `${md(s)} – ${md(e)}, ${year}`;
}
