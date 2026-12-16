import { Compass, Info, Thermometer } from 'lucide-react';
import type { PublicAreaFleetReport } from '@/lib/area-fleet-report-store';

const formatDate = (d: string, withWeekday = true) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', {
    ...(withWeekday ? { weekday: 'short' as const } : {}),
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

/**
 * "Fishing Reports Around Cabo" — general area fleet summary. Styled in slate/sky
 * (not the navy/gold crew cards) so it can't be mistaken for a TCB report.
 */
export function AreaFleetReport({ report }: { report: PublicAreaFleetReport | null }) {
  return (
    <section id="around-cabo" aria-labelledby="around-cabo-title" className="scroll-mt-24 max-w-[900px] mx-auto px-4 sm:px-6 pb-12 sm:pb-16">
      <div className="rounded-2xl border border-dashed border-sky-300/40 bg-slate-900/50 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex items-center gap-2 text-sky-300 text-sm uppercase tracking-widest font-semibold">
            <Compass className="w-4 h-4" /> Around Cabo
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/50 bg-sky-300/10 px-3 py-1 text-xs font-semibold text-sky-200">
            <Info className="w-3.5 h-3.5" /> Area fleet reports — not TCB catches.
          </span>
        </div>

        <h2 id="around-cabo-title" className="text-2xl sm:text-3xl font-display font-bold mb-2">
          Fishing Reports Around Cabo
        </h2>
        <p className="text-sm text-slate-300/80 mb-5">
          A general look at what fleets around Los Cabos have been reporting, updated daily. These are not catches by TCB or Cash Flow.
        </p>

        {report ? (
          <div className="rounded-xl bg-slate-800/60 border border-slate-600/40 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-300 mb-3">
              <time dateTime={report.reportDate} className="font-medium text-slate-100">
                {formatDate(report.reportDate)}
              </time>
              {report.sourcesFrom && report.sourcesTo && (
                <span className="text-xs text-slate-400">
                  Based on reports posted{' '}
                  {report.sourcesFrom === report.sourcesTo
                    ? formatDate(report.sourcesTo, false)
                    : `${formatDate(report.sourcesFrom, false)} – ${formatDate(report.sourcesTo, false)}`}
                </span>
              )}
            </div>

            <p className="text-[15px] leading-relaxed text-slate-100">{report.summary}</p>

            {(report.species.length > 0 || report.waterTemp) && (
              <div className="flex flex-wrap items-center gap-1.5 mt-4">
                {report.species.map((s) => (
                  <span key={s} className="rounded-full bg-sky-400/10 border border-sky-300/30 px-2.5 py-0.5 text-xs text-sky-200">
                    {s}
                  </span>
                ))}
                {report.waterTemp && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-300 ml-1">
                    <Thermometer className="w-3.5 h-3.5" /> Water {report.waterTemp}
                  </span>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl bg-slate-800/60 border border-slate-600/40 p-6 text-center text-sm text-slate-300">
            No area summary yet. Check back tomorrow.
          </div>
        )}

        <p className="text-xs text-slate-400 mt-4">
          Summarized in general terms from publicly posted fishing reports. Conditions change daily.
        </p>
      </div>
    </section>
  );
}
