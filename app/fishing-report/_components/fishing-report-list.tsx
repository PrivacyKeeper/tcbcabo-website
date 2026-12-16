import { Fish, Thermometer, Waves, MapPin } from 'lucide-react';
import type { PublicFishingReport } from '@/lib/fishing-reports';

const formatDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

export function FishingReportList({ reports }: { reports: PublicFishingReport[] }) {
  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 text-[#D1A861] text-sm uppercase tracking-widest font-semibold mb-3">
          <Fish className="w-4 h-4" /> From the Crew
        </div>
        <h1 className="text-3xl sm:text-4xl font-display font-bold mb-3">Fishing Report</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Written by the captains and crew of TCB (Cabo San Lucas) and Cash Flow (La Paz) after their days on the water.
        </p>
      </div>

      {reports.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#0E2B43]/60 p-10 text-center">
          <Fish className="w-8 h-8 mx-auto mb-3 text-[#D1A861]" />
          <p className="font-medium">No reports posted yet.</p>
          <p className="text-sm text-muted-foreground mt-1">Check back soon for updates from the boats.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {reports.map((r) => (
            <article key={r.id} className="rounded-xl border border-white/10 bg-[#0E2B43]/60 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground mb-1">
                <time dateTime={r.date}>{formatDate(r.date)}</time>
                {r.boatName && (
                  <span className="rounded-full bg-[#D1A861] px-2.5 py-0.5 text-xs font-bold text-[#0E2B43]">
                    {r.boatName}
                  </span>
                )}
              </div>
              <h2 className="text-xl font-display font-bold mb-3">{r.title}</h2>

              {r.species.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {r.species.map((s) => (
                    <span key={s} className="rounded-full border border-[#D1A861]/40 px-2.5 py-0.5 text-xs text-[#D1A861]">
                      {s}
                    </span>
                  ))}
                </div>
              )}

              {r.catches && (
                <div className="text-sm space-y-0.5 mb-3">
                  {r.catches.split('\n').map((line, i) => {
                    const m = /^(Boated|Released):\s*(.*)$/.exec(line);
                    return m ? (
                      <p key={i}>
                        <span className="font-semibold text-[#D1A861]">{m[1]}:</span> {m[2]}
                      </p>
                    ) : (
                      <p key={i}>{line}</p>
                    );
                  })}
                </div>
              )}

              {r.highlights && <p className="text-sm whitespace-pre-line mb-3">{r.highlights}</p>}

              {(r.conditions || r.waterTemp || r.hotspots) && (
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground mb-3">
                  {r.conditions && (
                    <span className="inline-flex items-center gap-1"><Waves className="w-3.5 h-3.5" /> {r.conditions}</span>
                  )}
                  {r.waterTemp && (
                    <span className="inline-flex items-center gap-1"><Thermometer className="w-3.5 h-3.5" /> {r.waterTemp}</span>
                  )}
                  {r.hotspots && (
                    <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {r.hotspots}</span>
                  )}
                </div>
              )}

              {r.images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {r.images.map((img) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={img.id}
                      src={img.url}
                      alt={img.altText ?? `${r.title} photo`}
                      loading="lazy"
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
