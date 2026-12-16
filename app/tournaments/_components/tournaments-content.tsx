'use client';

import { useState } from 'react';
import { CalendarDays, ExternalLink, Info, MapPin, Send, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TOURNAMENT_DATES_NOTE, formatDateRange, type TournamentRecord } from '@/lib/tournaments';

interface BoatEntry {
  boatId: string;
  boatName: string;
  boatSlug: string;
  dates: string[];
}

interface Props {
  tournaments: TournamentRecord[];
  entries: Record<string, BoatEntry[]>;
  today: string;
}

export function TournamentsContent({ tournaments, entries, today }: Props) {
  const [inquiry, setInquiry] = useState<TournamentRecord | null>(null);
  const [showPast, setShowPast] = useState(false);

  const upcoming = tournaments.filter((t) => t.endDate >= today);
  const past = tournaments.filter((t) => t.endDate < today);

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 text-[#D1A861] text-sm uppercase tracking-widest font-semibold mb-3">
          <Trophy className="w-4 h-4" /> Tournament Calendar
        </div>
        <h1 className="text-3xl sm:text-4xl font-display font-bold mb-3">Cabo &amp; Baja Fishing Tournaments</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Major tournaments in Los Cabos and around Baja California Sur. Interested in fishing one aboard TCB? Send us a
          tournament charter inquiry and we&apos;ll get back to you.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-[#D1A861]/40 bg-[#D1A861]/10 px-4 py-3 text-sm mb-8">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#D1A861]" />
        <span>{TOURNAMENT_DATES_NOTE}</span>
      </div>

      {upcoming.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">No upcoming tournaments listed yet.</p>
      ) : (
        <div className="space-y-4">
          {upcoming.map((t) => (
            <TournamentCard key={t.slug} t={t} entries={entries[t.slug] ?? []} onBook={() => setInquiry(t)} />
          ))}
        </div>
      )}

      {past.length > 0 && (
        <div className="mt-10 text-center">
          <Button variant="ghost" size="sm" onClick={() => setShowPast(!showPast)}>
            {showPast ? 'Hide past tournaments' : `Show past tournaments (${past.length})`}
          </Button>
          {showPast && (
            <div className="space-y-4 mt-4 opacity-60 text-left">
              {[...past].reverse().map((t) => (
                <TournamentCard key={t.slug} t={t} entries={entries[t.slug] ?? []} past />
              ))}
            </div>
          )}
        </div>
      )}

      <InquiryDialog tournament={inquiry} onClose={() => setInquiry(null)} />
    </div>
  );
}

function TournamentCard({
  t,
  entries,
  onBook,
  past,
}: {
  t: TournamentRecord;
  entries: BoatEntry[];
  onBook?: () => void;
  past?: boolean;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#0E2B43]/60 p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-display font-bold">{t.name}</h2>
            {entries.map((e) => (
              <span
                key={e.boatId}
                className="inline-flex items-center gap-1 rounded-full bg-[#D1A861] px-2.5 py-0.5 text-xs font-bold text-[#0E2B43]"
              >
                <Trophy className="w-3 h-3" /> {e.boatName} {past ? 'fished' : 'fishing'}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-[#D1A861]" />
              {t.flexibleDays ? `${formatDateRange(t.startDate, t.endDate)} (fish any ${t.flexibleDays} days)` : formatDateRange(t.startDate, t.endDate)}
            </span>
            {t.fishingStart && t.fishingEnd && (
              <span>Fishing days: {formatDateRange(t.fishingStart, t.fishingEnd)}</span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#D1A861]" /> {t.location}
            </span>
          </div>
          {t.organizer && <p className="text-sm text-muted-foreground">Organizer: {t.organizer}</p>}
          {t.description && <p className="text-sm">{t.description}</p>}
          {t.sourceUrl && (
            <a
              href={t.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-[#D1A861] hover:underline"
            >
              Official tournament info <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
        {onBook && (
          <Button onClick={onBook} className="shrink-0 bg-[#D1A861] text-[#0E2B43] hover:bg-[#D1A861]/90 font-bold">
            <Send className="w-4 h-4 mr-1.5" /> Book TCB
          </Button>
        )}
      </div>
    </div>
  );
}

function InquiryDialog({ tournament, onClose }: { tournament: TournamentRecord | null; onClose: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);
  const [openFor, setOpenFor] = useState<string | null>(null);

  // Prefill the message each time the dialog opens for a different tournament.
  if (tournament && openFor !== tournament.slug) {
    setOpenFor(tournament.slug);
    setForm((f) => ({
      ...f,
      message: `I'm interested in chartering TCB for the ${tournament.name} (${formatDateRange(tournament.startDate, tournament.endDate)}). Please send me availability and details.`,
    }));
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tournament) return;
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error('Please fill in your name, email and message');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          subject: `Tournament charter inquiry: ${tournament.name} (TCB)`,
          message: form.message,
        }),
      });
      if (!res.ok) throw new Error('send failed');
      toast.success('Inquiry sent! We’ll be in touch soon.');
      setForm({ name: '', email: '', phone: '', message: '' });
      setOpenFor(null);
      onClose();
    } catch {
      toast.error('Failed to send inquiry. Please try calling us.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog
      open={!!tournament}
      onOpenChange={(open) => {
        if (!open) {
          setOpenFor(null);
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Book TCB for {tournament?.name}</DialogTitle>
          <DialogDescription>
            Send a tournament charter inquiry. This is not a confirmed booking — we&apos;ll reply with availability.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="t-name">Name *</Label>
            <Input id="t-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="t-email">Email *</Label>
              <Input id="t-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="t-phone">Phone</Label>
              <Input id="t-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div>
            <Label htmlFor="t-message">Message *</Label>
            <Textarea id="t-message" rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <Button type="submit" disabled={sending} className="w-full bg-[#D1A861] text-[#0E2B43] hover:bg-[#D1A861]/90 font-bold">
            {sending ? 'Sending…' : 'Send Inquiry'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
