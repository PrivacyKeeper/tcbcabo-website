export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { listEntries, listTournaments, type BoatEntry } from '@/lib/tournament-store';
import { TournamentsContent } from './_components/tournaments-content';

export const metadata: Metadata = {
  title: 'Cabo Fishing Tournaments | Striped World Charters',
  description:
    'Los Cabos and Baja fishing tournament calendar — Bisbee’s Black & Blue, Los Cabos Offshore, Tuna Jackpot and more. See which tournaments TCB and Cash Flow are fishing and send a tournament charter inquiry.',
};

export default async function TournamentsPage() {
  const { tournaments } = await listTournaments();
  let entries: Record<string, BoatEntry[]> = {};
  try {
    entries = await listEntries();
  } catch (error) {
    console.error('Tournament entries error:', error);
  }
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <SiteHeader />
      <main className="pt-20">
        <TournamentsContent tournaments={tournaments} entries={entries} today={today} />
      </main>
      <SiteFooter />
    </>
  );
}
