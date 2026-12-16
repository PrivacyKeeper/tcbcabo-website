/**
 * Dry run of the "Fishing Reports Around Cabo" summarizer: fetches the sources and
 * asks Gemini for a summary, then prints it. Writes nothing to the database.
 *   GEMINI_API_KEY=... npx tsx scripts/area-fleet-report-dry-run.ts
 */
import { caboToday, fetchFreshReports, fingerprint, summarizeReports } from '../lib/area-fleet-reports';

async function main() {
  const { items, errors } = await fetchFreshReports();
  console.error(`Fresh source items: ${items.length}`);
  for (const i of items) console.error(` - ${i.source} | ${i.publishedAt.toISOString().slice(0, 10)} | ${i.title.slice(0, 80)} | ${i.text.length} chars`);
  if (errors.length) console.error('Source errors:', errors);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');
  const result = await summarizeReports(items, apiKey);
  const dates = items.map((i) => i.publishedAt.toISOString().slice(0, 10)).sort();
  console.log(JSON.stringify({
    reportDate: caboToday(),
    result,
    sourceCount: items.length,
    sourcesFrom: dates[0] ?? null,
    sourcesTo: dates[dates.length - 1] ?? null,
    sourceFingerprint: fingerprint(items),
  }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
