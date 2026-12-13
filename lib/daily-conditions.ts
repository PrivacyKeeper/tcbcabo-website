/**
 * Daily Cabo San Lucas (and La Paz) weather + sea conditions report.
 *
 * Data: Open-Meteo forecast + marine APIs (free, no API key).
 * The fishing portion is CONDITIONS-BASED ONLY: it reports weather/sea state
 * and which species our own species calendar (SPECIES_DATA) lists as in season.
 * It never states catches, prices, availability or boat details.
 */
import { SPECIES_DATA } from '@/lib/charter-data';

export const REPORT_TIMEZONE = 'America/Mazatlan'; // Baja California Sur, UTC-7, no DST

const LOCATIONS = {
  cabo: { name: 'Cabo San Lucas', lat: 22.88, lon: -109.91 },
  laPaz: { name: 'La Paz', lat: 24.16, lon: -110.33 },
} as const;

type Location = (typeof LOCATIONS)[keyof typeof LOCATIONS];

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const MARINE_URL = 'https://marine-api.open-meteo.com/v1/marine';

const M_TO_FT = 3.28084;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const WMO: Record<number, string> = {
  0: 'Clear skies', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 80: 'Rain showers', 81: 'Rain showers',
  82: 'Heavy rain showers', 95: 'Thunderstorms', 96: 'Thunderstorms', 99: 'Thunderstorms',
};

export interface LocationConditions {
  location: string;
  weather: string;
  airTempHighF: number | null;
  airTempLowF: number | null;
  windKnots: number | null;
  windGustKnots: number | null;
  windDirection: string | null;
  waveHeightFt: number | null;
  wavePeriodS: number | null;
  waveDirection: string | null;
  waterTempF: number | null;
  waterTempC: number | null;
  sunrise: string | null;
  sunset: string | null;
  rainChancePct: number | null;
  uvIndexMax: number | null;
  tides: string | null;
}

export interface DailyConditionsPayload {
  reportDate: string; // YYYY-MM-DD in Cabo local time
  title: string;
  summary: string;
  outlook: string;
  conditions: string;
  waterTemp: string | null;
  wind: string | null;
  seas: string | null;
  sunrise: string | null;
  sunset: string | null;
  tides: string | null;
  inSeason: string[];
  laPazSummary: string | null;
  data: { cabo: LocationConditions; laPaz: LocationConditions | null };
}

async function getJson(url: string): Promise<any> {
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Open-Meteo request failed (${res.status}): ${url}`);
  return res.json();
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const round = (v: number | null, d = 0) => (v === null ? null : Math.round(v * 10 ** d) / 10 ** d);

export function compass(deg: number | null): string | null {
  if (deg === null) return null;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

/** "2026-12-12T06:50" -> "6:50 AM" (Open-Meteo returns local wall-clock times). */
export function formatLocalTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const m = /T(\d{2}):(\d{2})/.exec(iso);
  if (!m) return null;
  const h = Number(m[1]);
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

export function localDateString(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: REPORT_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Approximate high/low tide times from the modelled hourly sea level (local turning points). */
export function tideTurns(times: string[] = [], levels: (number | null)[] = []): string | null {
  const turns: string[] = [];
  for (let i = 1; i < levels.length - 1; i++) {
    const [a, b, c] = [levels[i - 1], levels[i], levels[i + 1]];
    if (a === null || b === null || c === null) continue;
    if (b > a && b >= c) turns.push(`high ~${formatLocalTime(times[i])}`);
    else if (b < a && b <= c) turns.push(`low ~${formatLocalTime(times[i])}`);
  }
  return turns.length ? turns.join(', ') : null;
}

async function fetchLocation(loc: Location): Promise<LocationConditions> {
  const common = `latitude=${loc.lat}&longitude=${loc.lon}&timezone=${encodeURIComponent(REPORT_TIMEZONE)}&forecast_days=1`;
  const [wx, sea] = await Promise.all([
    getJson(
      `${FORECAST_URL}?${common}&wind_speed_unit=kn&temperature_unit=fahrenheit` +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,precipitation_probability_max,uv_index_max'
    ),
    getJson(
      `${MARINE_URL}?${common}` +
        '&daily=wave_height_max,wave_period_max,wave_direction_dominant' +
        '&hourly=sea_surface_temperature,sea_level_height_msl'
    ).catch(() => null), // marine data is optional; weather alone still makes a report
  ]);

  const d = wx?.daily ?? {};
  const sd = sea?.daily ?? {};
  const sstValues: number[] = (sea?.hourly?.sea_surface_temperature ?? []).filter((v: unknown) => num(v) !== null);
  const sstC = sstValues.length ? sstValues.reduce((s, v) => s + v, 0) / sstValues.length : null;
  const waveM = num(sd.wave_height_max?.[0]);

  return {
    location: loc.name,
    weather: WMO[num(d.weather_code?.[0]) ?? -1] ?? 'Mixed conditions',
    airTempHighF: round(num(d.temperature_2m_max?.[0])),
    airTempLowF: round(num(d.temperature_2m_min?.[0])),
    windKnots: round(num(d.wind_speed_10m_max?.[0])),
    windGustKnots: round(num(d.wind_gusts_10m_max?.[0])),
    windDirection: compass(num(d.wind_direction_10m_dominant?.[0])),
    waveHeightFt: waveM === null ? null : round(waveM * M_TO_FT, 1),
    wavePeriodS: round(num(sd.wave_period_max?.[0])),
    waveDirection: compass(num(sd.wave_direction_dominant?.[0])),
    waterTempC: round(sstC, 1),
    waterTempF: sstC === null ? null : round((sstC * 9) / 5 + 32, 1),
    sunrise: formatLocalTime(d.sunrise?.[0]),
    sunset: formatLocalTime(d.sunset?.[0]),
    rainChancePct: round(num(d.precipitation_probability_max?.[0])),
    uvIndexMax: round(num(d.uv_index_max?.[0])),
    tides: tideTurns(sea?.hourly?.time, sea?.hourly?.sea_level_height_msl),
  };
}

/** Species our own site calendar (SPECIES_DATA.season, e.g. "June – November") lists for this month. */
export function speciesInSeason(monthIndex: number): string[] {
  const out: string[] = [];
  for (const sp of Object.values(SPECIES_DATA)) {
    const season = String(sp?.season ?? '').split('(')[0].toLowerCase();
    const found = season.match(/[a-z]{3,}/g)?.map((w) => MONTHS.indexOf(w.slice(0, 3))).filter((i) => i >= 0) ?? [];
    if (found.length < 2) continue;
    const [start, end] = found;
    const inRange = start <= end ? monthIndex >= start && monthIndex <= end : monthIndex >= start || monthIndex <= end;
    if (inRange && sp?.name) out.push(String(sp.name));
  }
  return out;
}

/** Plain-language sea-state outlook from wind and wave height. Not a catch forecast. */
export function seaOutlook(c: LocationConditions): string {
  const wind = c.windKnots ?? 0;
  const gust = c.windGustKnots ?? wind;
  const waves = c.waveHeightFt ?? 0;
  if (wind >= 20 || gust >= 28 || waves >= 8) return 'Rough — a day to check with the captain before heading out';
  if (wind >= 13 || waves >= 5) return 'Moderate — some chop offshore, comfortable for most anglers';
  return 'Comfortable — light wind and manageable seas';
}

function windText(c: LocationConditions): string | null {
  if (c.windKnots === null) return null;
  const gust = c.windGustKnots !== null && c.windGustKnots > c.windKnots ? `, gusts to ${c.windGustKnots} kn` : '';
  return `${c.windDirection ? `${c.windDirection} ` : ''}up to ${c.windKnots} kn${gust}`;
}

function seasText(c: LocationConditions): string | null {
  if (c.waveHeightFt === null) return null;
  const period = c.wavePeriodS ? ` at ${c.wavePeriodS}s` : '';
  const dir = c.waveDirection ? ` from the ${c.waveDirection}` : '';
  return `Up to ${c.waveHeightFt} ft${period}${dir}`;
}

function waterText(c: LocationConditions): string | null {
  return c.waterTempF === null ? null : `${c.waterTempF}°F (${c.waterTempC}°C)`;
}

function sentence(c: LocationConditions): string {
  const parts = [
    `${c.weather} in ${c.location}${c.airTempHighF !== null ? ` with a high near ${c.airTempHighF}°F` : ''}.`,
    windText(c) ? `Wind ${windText(c)}.` : '',
    seasText(c) ? `Seas ${seasText(c)!.charAt(0).toLowerCase()}${seasText(c)!.slice(1)}.` : '',
    waterText(c) ? `Water temperature around ${waterText(c)}.` : '',
  ];
  return parts.filter(Boolean).join(' ');
}

export async function buildDailyConditionsReport(now = new Date()): Promise<DailyConditionsPayload> {
  const [cabo, laPaz] = await Promise.all([
    fetchLocation(LOCATIONS.cabo),
    fetchLocation(LOCATIONS.laPaz).catch(() => null),
  ]);

  const reportDate = localDateString(now);
  const monthIndex = Number(reportDate.slice(5, 7)) - 1;
  const inSeason = speciesInSeason(monthIndex);
  const outlook = seaOutlook(cabo);

  const sun = cabo.sunrise && cabo.sunset ? ` Sunrise ${cabo.sunrise}, sunset ${cabo.sunset}.` : '';
  const seasonLine = inSeason.length ? ` In season on our species calendar: ${inSeason.join(', ')}.` : '';
  const summary = `${sentence(cabo)}${sun} Sea-state outlook: ${outlook}.${seasonLine}`;

  return {
    reportDate,
    title: `Cabo Conditions — ${new Date(`${reportDate}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })}`,
    summary,
    outlook,
    conditions: `${cabo.weather}${cabo.airTempHighF !== null ? `, ${cabo.airTempHighF}°F` : ''}`,
    waterTemp: waterText(cabo),
    wind: windText(cabo),
    seas: seasText(cabo),
    sunrise: cabo.sunrise,
    sunset: cabo.sunset,
    tides: cabo.tides,
    inSeason,
    laPazSummary: laPaz ? sentence(laPaz) : null,
    data: { cabo, laPaz },
  };
}
