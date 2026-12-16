export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getPublishedReports, type PublicFishingReport } from '@/lib/fishing-reports';
import { FishingReportList } from './_components/fishing-report-list';

export const metadata: Metadata = {
  title: 'Cabo Fishing Report from Our Crew | Striped World Charters',
  description:
    'Fishing reports written by the captains and crew of TCB (58’ Viking, Cabo San Lucas) and Cash Flow (26’ Angler, La Paz): species caught and released, notes and photos.',
};

export default async function FishingReportPage() {
  let reports: PublicFishingReport[] = [];
  try {
    reports = await getPublishedReports(30);
  } catch (error) {
    console.error('Fishing report page error:', error);
  }

  return (
    <>
      <SiteHeader />
      <main className="pt-20">
        <FishingReportList reports={reports} />
      </main>
      <SiteFooter />
    </>
  );
}
