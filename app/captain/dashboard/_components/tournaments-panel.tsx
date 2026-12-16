"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ExternalLink, Loader2, Pencil, Plus, Trash2, Trophy, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  TOURNAMENT_DATES_NOTE,
  dateRange,
  formatDateRange,
  shortBoatName,
  type TournamentRecord,
} from "@/lib/tournaments";

type Boat = { id: string; name: string; slug: string };
type BoatEntry = { boatId: string; boatName: string; dates: string[] };

type MarkResult = {
  blocked: string[];
  adopted: string[];
  alreadyMarked: string[];
  skipped: { date: string; reason: string }[];
  pendingBookings: string[];
};

const EMPTY_FORM = {
  name: "",
  organizer: "",
  location: "Cabo San Lucas",
  startDate: "",
  endDate: "",
  fishingStart: "",
  fishingEnd: "",
  flexibleDays: "",
  description: "",
  sourceUrl: "",
};

function describeMark(boatName: string, r: MarkResult) {
  const parts = [`${boatName} marked.`];
  const blocked = r.blocked.length + r.adopted.length;
  parts.push(`${blocked} day${blocked === 1 ? "" : "s"} blocked on the calendar.`);
  if (r.skipped.length) {
    parts.push(`Not blocked: ${r.skipped.map((s) => `${s.date} (${s.reason})`).join(", ")}.`);
  }
  if (r.pendingBookings.length) {
    parts.push(`Heads up: unpaid booking request(s) on ${r.pendingBookings.join(", ")}.`);
  }
  return parts.join(" ");
}

export function TournamentsPanel({ boats }: { boats: Boat[] }) {
  const [tournaments, setTournaments] = useState<TournamentRecord[]>([]);
  const [entries, setEntries] = useState<Record<string, BoatEntry[]>>({});
  const [tableReady, setTableReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null); // slug or "new"
  const [form, setForm] = useState(EMPTY_FORM);
  const [picking, setPicking] = useState<{ slug: string; boatId: string; dates: string[] } | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/tournaments", { cache: "no-store" });
      const data = await res.json();
      setTournaments(data?.tournaments ?? []);
      setEntries(data?.entries ?? {});
      setTableReady(!!data?.tableReady);
    } catch {
      toast.error("Failed to load tournaments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const mark = async (t: TournamentRecord, boat: Boat, dates?: string[]) => {
    setBusy(`${t.slug}:${boat.id}`);
    try {
      const res = await fetch(`/api/tournaments/${t.slug}/entries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boatId: boat.id, dates }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to mark boat");
      const msg = describeMark(shortBoatName(boat.name), data.result);
      if (data.result.skipped.length || data.result.pendingBookings.length) {
        toast.warning(msg, { duration: 10000 });
      } else {
        toast.success(msg);
      }
      setPicking(null);
      await load();
    } catch (error: any) {
      toast.error(error?.message || "Failed to mark boat");
    } finally {
      setBusy(null);
    }
  };

  const unmark = async (t: TournamentRecord, boat: Boat) => {
    if (!confirm(`Remove ${shortBoatName(boat.name)} from ${t.name}? Its tournament days will reopen on the calendar.`)) return;
    setBusy(`${t.slug}:${boat.id}`);
    try {
      const res = await fetch(`/api/tournaments/${t.slug}/entries`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boatId: boat.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to unmark boat");
      toast.success(`${shortBoatName(boat.name)} removed. ${data.result.removed} calendar day(s) reopened.`);
      await load();
    } catch (error: any) {
      toast.error(error?.message || "Failed to unmark boat");
    } finally {
      setBusy(null);
    }
  };

  const startEdit = (t?: TournamentRecord) => {
    setEditing(t ? t.slug : "new");
    setForm(
      t
        ? {
            name: t.name,
            organizer: t.organizer ?? "",
            location: t.location,
            startDate: t.startDate,
            endDate: t.endDate,
            fishingStart: t.fishingStart ?? "",
            fishingEnd: t.fishingEnd ?? "",
            flexibleDays: t.flexibleDays ? String(t.flexibleDays) : "",
            description: t.description ?? "",
            sourceUrl: t.sourceUrl ?? "",
          }
        : EMPTY_FORM,
    );
  };

  const save = async () => {
    setBusy("save");
    try {
      const isNew = editing === "new";
      const res = await fetch(isNew ? "/api/tournaments" : `/api/tournaments/${editing}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save tournament");
      toast.success(isNew ? "Tournament added" : "Tournament updated");
      setEditing(null);
      await load();
    } catch (error: any) {
      toast.error(error?.message || "Failed to save tournament", { duration: 10000 });
    } finally {
      setBusy(null);
    }
  };

  const remove = async (t: TournamentRecord) => {
    if (!confirm(`Remove ${t.name} from the tournament list? Any boat calendar blocks for it will be released.`)) return;
    setBusy(`remove:${t.slug}`);
    try {
      const res = await fetch(`/api/tournaments/${t.slug}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to remove tournament");
      toast.success("Tournament removed");
      await load();
    } catch (error: any) {
      toast.error(error?.message || "Failed to remove tournament", { duration: 10000 });
    } finally {
      setBusy(null);
    }
  };

  const field = (key: keyof typeof EMPTY_FORM, label: string, type = "text", placeholder?: string) => (
    <div>
      <Label className="mb-1 block text-xs text-muted-foreground">{label}</Label>
      <Input
        type={type}
        value={form[key]}
        placeholder={placeholder}
        onChange={(event) => setForm({ ...form, [key]: event.target.value })}
      />
    </div>
  );

  const upcoming = tournaments.filter((t) => t.endDate >= today);

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <Trophy className="h-5 w-5 text-primary" />
            Tournaments
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Mark which boat is fishing a tournament. Its days are blocked on that boat&apos;s booking calendar and a
            &quot;fishing&quot; badge shows on the public Tournaments page. Unmarking reopens only those days.
          </p>
        </div>
        {editing === null && (
          <Button size="sm" variant="outline" onClick={() => startEdit()} disabled={!tableReady}>
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
        )}
      </div>

      {!tableReady && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          Showing the built-in tournament list. Adding or editing tournaments needs the Tournament table — run
          prisma/sql/tournaments.sql in the Supabase SQL editor. Marking boats works now.
        </p>
      )}

      {editing !== null && (
        <div className="space-y-3 rounded-lg border border-primary/40 bg-card p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">{editing === "new" ? "Add tournament" : "Edit tournament"}</h3>
            <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          {field("name", "Name *")}
          <div className="grid grid-cols-2 gap-3">
            {field("organizer", "Organizer")}
            {field("location", "Location *")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {field("startDate", "Event starts *", "date")}
            {field("endDate", "Event ends *", "date")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {field("fishingStart", "First fishing day", "date")}
            {field("fishingEnd", "Last fishing day", "date")}
          </div>
          {field("flexibleDays", "Fish any N days in the window (leave blank for fixed days)", "number")}
          <div>
            <Label className="mb-1 block text-xs text-muted-foreground">Short description</Label>
            <Textarea
              rows={2}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </div>
          {field("sourceUrl", "Official link (organizer site)", "url", "https://")}
          <p className="text-xs text-muted-foreground">
            Use the organizer&apos;s dates. Don&apos;t list fees or prizes unless confirmed by the organizer.
          </p>
          <Button onClick={save} disabled={busy === "save"} className="w-full">
            {busy === "save" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Save tournament
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : upcoming.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No upcoming tournaments.</p>
      ) : (
        <div className="space-y-3">
          {upcoming.map((t) => {
            const tEntries = entries[t.slug] ?? [];
            return (
              <div key={t.slug} className="space-y-3 rounded-lg border border-border/30 bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold">{t.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateRange(t.startDate, t.endDate)}
                      {t.fishingStart && t.fishingEnd ? ` · fishing ${formatDateRange(t.fishingStart, t.fishingEnd)}` : ""}
                      {t.flexibleDays ? ` · fish any ${t.flexibleDays} days` : ""} · {t.location}
                    </p>
                    {t.sourceUrl && (
                      <a href={t.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                        Organizer site <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  {tableReady && (
                    <div className="flex shrink-0 gap-1">
                      <Button size="sm" variant="ghost" onClick={() => startEdit(t)} aria-label="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(t)}
                        disabled={busy === `remove:${t.slug}`}
                        className="text-destructive hover:text-destructive"
                        aria-label="Remove"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {boats.map((boat) => {
                    const entry = tEntries.find((e) => e.boatId === boat.id);
                    const key = `${t.slug}:${boat.id}`;
                    const name = shortBoatName(boat.name);
                    return (
                      <div key={boat.id} className="flex items-center gap-2">
                        {entry ? (
                          <Button size="sm" onClick={() => unmark(t, boat)} disabled={busy === key}>
                            {busy === key ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Trophy className="mr-1 h-4 w-4" />}
                            {name} fishing ✓
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy === key}
                            onClick={() =>
                              t.flexibleDays ? setPicking({ slug: t.slug, boatId: boat.id, dates: [] }) : mark(t, boat)
                            }
                          >
                            {busy === key ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
                            Mark {name} fishing
                          </Button>
                        )}
                        {entry && (
                          <span className="text-xs text-muted-foreground">
                            Blocked: {entry.dates.map((d) => d.slice(5)).join(", ")}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {picking?.slug === t.slug && t.flexibleDays && (
                  <div className="space-y-2 rounded-md border border-border/40 p-3">
                    <p className="text-xs text-muted-foreground">
                      Pick the {t.flexibleDays} days {shortBoatName(boats.find((b) => b.id === picking.boatId)?.name ?? "")} will fish
                      ({picking.dates.length}/{t.flexibleDays} selected):
                    </p>
                    <div className="grid grid-cols-7 gap-1">
                      {dateRange(t.startDate, t.endDate).map((d) => {
                        const on = picking.dates.includes(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() =>
                              setPicking({
                                ...picking,
                                dates: on ? picking.dates.filter((x) => x !== d) : [...picking.dates, d].slice(-t.flexibleDays!),
                              })
                            }
                            className={`rounded px-1 py-1 text-xs ${on ? "bg-primary text-primary-foreground" : "border border-border/30"}`}
                          >
                            {Number(d.slice(8))}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={picking.dates.length !== t.flexibleDays || busy !== null}
                        onClick={() => {
                          const boat = boats.find((b) => b.id === picking.boatId);
                          if (boat) mark(t, boat, picking.dates);
                        }}
                      >
                        Block these days
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setPicking(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs text-muted-foreground">{TOURNAMENT_DATES_NOTE}</p>
    </section>
  );
}
