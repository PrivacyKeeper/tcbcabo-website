'use client';

import { useEffect, useState } from 'react';
import {
  Sun, CloudSun, Cloud, CloudFog, CloudDrizzle, CloudRain, CloudLightning, Snowflake,
  Wind, Waves, Droplets, Loader2, type LucideIcon,
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import type { WeatherPayload } from '@/app/api/weather/route';

// WMO weather codes -> label + icon
function describe(code: number): { label: string; Icon: LucideIcon } {
  if (code === 0) return { label: 'Clear', Icon: Sun };
  if (code <= 2) return { label: 'Partly cloudy', Icon: CloudSun };
  if (code === 3) return { label: 'Overcast', Icon: Cloud };
  if (code <= 48) return { label: 'Fog', Icon: CloudFog };
  if (code <= 57) return { label: 'Drizzle', Icon: CloudDrizzle };
  if (code <= 67 || (code >= 80 && code <= 82)) return { label: 'Rain', Icon: CloudRain };
  if (code <= 77 || code === 85 || code === 86) return { label: 'Snow', Icon: Snowflake };
  return { label: 'Thunderstorms', Icon: CloudLightning };
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const compass = (deg: number) => COMPASS[Math.round(deg / 45) % 8];

function dayLabel(date: string, i: number) {
  if (i === 0) return 'Today';
  const d = new Date(`${date}T12:00:00`);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// Shared cache so multiple buttons on one page only fetch once.
let cached: Promise<WeatherPayload> | null = null;
function loadWeather() {
  if (!cached) {
    cached = fetch('/api/weather').then((r) => {
      if (!r.ok) throw new Error('weather');
      return r.json();
    });
    cached.catch(() => { cached = null; });
  }
  return cached;
}

interface Props {
  /** "nav" = compact header button, "inline" = pill used on page content */
  variant?: 'nav' | 'inline';
  className?: string;
}

export function WeatherButton({ variant = 'nav', className = '' }: Props) {
  const [data, setData] = useState<WeatherPayload | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    loadWeather()
      .then((d) => alive && setData(d))
      .catch(() => alive && setError(true));
    return () => { alive = false; };
  }, []);

  const current = data ? describe(data.current.code) : null;
  const CurrentIcon = current?.Icon ?? CloudSun;

  const trigger =
    variant === 'nav' ? (
      <button
        type="button"
        aria-label="Cabo San Lucas 10-day weather forecast"
        className={`flex items-center gap-1.5 rounded-md px-2 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground ${className}`}
      >
        <CurrentIcon className="h-4 w-4 text-primary" />
        <span className="font-mono">{data ? `${data.current.temp}°` : '—'}</span>
      </button>
    ) : (
      <button
        type="button"
        className={`inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 ${className}`}
      >
        <CurrentIcon className="h-4 w-4" />
        {data ? `Cabo ${data.current.temp}°F · 10-day forecast` : 'Cabo 10-day forecast'}
      </button>
    );

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto border-white/10 bg-[#0a1628] text-white">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Cabo San Lucas — 10-Day Forecast</DialogTitle>
          <DialogDescription className="text-white/60">
            Air temperature, wind and offshore wave height for planning your day on the water.
          </DialogDescription>
        </DialogHeader>

        {error && <p className="py-6 text-center text-sm text-white/60">Forecast is unavailable right now. Please try again shortly.</p>}

        {!data && !error && (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        )}

        {data && current && (
          <>
            <div className="flex items-center gap-4 rounded-lg border border-white/10 bg-white/5 p-4">
              <current.Icon className="h-10 w-10 text-primary" />
              <div>
                <div className="text-3xl font-bold">{data.current.temp}°F</div>
                <div className="text-sm text-white/70">{current.label} · Wind {data.current.windKt} kt</div>
              </div>
            </div>

            <ul className="divide-y divide-white/5">
              {data.days.map((day, i) => {
                const { label, Icon } = describe(day.code);
                return (
                  <li key={day.date} className="grid grid-cols-[88px_28px_1fr] items-center gap-3 py-2.5 text-sm sm:grid-cols-[110px_28px_1fr_auto]">
                    <span className="font-semibold">{dayLabel(day.date, i)}</span>
                    <Icon className="h-5 w-5 text-primary" aria-label={label} />
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-white/70">
                      <span className="text-white">{day.high}° / {day.low}°</span>
                      <span className="flex items-center gap-1"><Wind className="h-3.5 w-3.5" />{compass(day.windDir)} {day.windKt}{day.gustKt > day.windKt ? `–${day.gustKt}` : ''} kt</span>
                      {day.waveFt != null && (
                        <span className="flex items-center gap-1"><Waves className="h-3.5 w-3.5" />{day.waveFt} ft</span>
                      )}
                    </div>
                    {day.rainChance != null && (
                      <span className="col-start-3 flex items-center gap-1 text-xs text-white/50 sm:col-start-auto">
                        <Droplets className="h-3.5 w-3.5" />{day.rainChance}%
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            <p className="text-[11px] leading-relaxed text-white/40">
              Forecast data: Open-Meteo. Wind in knots (sustained–gusts), waves are max offshore height.
              Forecasts change — your captain makes the final call on sea conditions.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
