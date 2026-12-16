import { NextResponse } from 'next/server';

// Cabo San Lucas marina / offshore points. Open-Meteo is free and needs no API key.
const LAND = { lat: 22.8905, lon: -109.9167 };
const SEA = { lat: 22.85, lon: -109.9 };
const TZ = 'America/Mazatlan';
const DAYS = 10;

export const revalidate = 1800; // cache for 30 minutes

export interface ForecastDay {
  date: string;
  code: number;
  high: number;
  low: number;
  rainChance: number | null;
  windKt: number;
  gustKt: number;
  windDir: number;
  waveFt: number | null;
}

export interface WeatherPayload {
  current: { temp: number; code: number; windKt: number; time: string };
  days: ForecastDay[];
  updatedAt: string;
}

export async function GET() {
  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${LAND.lat}&longitude=${LAND.lon}` +
    '&current=temperature_2m,weather_code,wind_speed_10m' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,' +
    'wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant' +
    `&temperature_unit=fahrenheit&wind_speed_unit=kn&timezone=${encodeURIComponent(TZ)}&forecast_days=${DAYS}`;
  const marineUrl =
    `https://marine-api.open-meteo.com/v1/marine?latitude=${SEA.lat}&longitude=${SEA.lon}` +
    `&daily=wave_height_max&length_unit=imperial&timezone=${encodeURIComponent(TZ)}&forecast_days=${DAYS}`;

  try {
    const [fRes, mRes] = await Promise.all([
      fetch(forecastUrl, { next: { revalidate } }),
      fetch(marineUrl, { next: { revalidate } }).catch(() => null),
    ]);
    if (!fRes.ok) throw new Error(`forecast ${fRes.status}`);
    const f = await fRes.json();
    const m = mRes && mRes.ok ? await mRes.json() : null;
    const d = f.daily;

    const days: ForecastDay[] = d.time.map((date: string, i: number) => ({
      date,
      code: d.weather_code[i],
      high: Math.round(d.temperature_2m_max[i]),
      low: Math.round(d.temperature_2m_min[i]),
      rainChance: d.precipitation_probability_max?.[i] ?? null,
      windKt: Math.round(d.wind_speed_10m_max[i]),
      gustKt: Math.round(d.wind_gusts_10m_max[i]),
      windDir: d.wind_direction_10m_dominant[i],
      waveFt: m?.daily?.wave_height_max?.[i] != null ? Math.round(m.daily.wave_height_max[i] * 10) / 10 : null,
    }));

    const payload: WeatherPayload = {
      current: {
        temp: Math.round(f.current.temperature_2m),
        code: f.current.weather_code,
        windKt: Math.round(f.current.wind_speed_10m),
        time: f.current.time,
      },
      days,
      updatedAt: new Date().toISOString(),
    };
    return NextResponse.json(payload);
  } catch (err) {
    console.error('[weather] fetch failed', err);
    return NextResponse.json({ error: 'Weather unavailable' }, { status: 502 });
  }
}
