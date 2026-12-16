import { createHash } from 'crypto';

/**
 * "Fishing Reports Around Cabo" — a daily, general summary of what public fleet
 * reports say about the waters around Los Cabos. These are AREA FLEET reports,
 * never TCB catches. The summary must not name or promote other boats, captains,
 * fleets or charter companies, must not copy text word for word and must not add
 * anything that is not in the source reports.
 */

export const FRESH_DAYS = 7;
const CABO_TZ = 'America/Mazatlan';
const UA = 'Mozilla/5.0 (compatible; StripedWorldChartersReportBot/1.0; +https://www.stripedworldcharters.com)';
const MAX_SOURCE_CHARS = 6000;
const GEMINI_MODELS = ['gemini-flash-latest', 'gemini-2.5-flash'];

export interface SourceItem {
  source: string;
  title: string;
  publishedAt: Date;
  text: string;
}

export interface AreaFleetSummary {
  summary: string;
  species: string[];
  waterTemp: string | null;
}

// ---------------------------------------------------------------- fetching

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,application/rss+xml,application/xml;q=0.9,*/*;q=0.8' },
    signal: AbortSignal.timeout(20000),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', deg: '°', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…' };

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function htmlToText(html: string): string {
  const stripped = html
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<(script|style|noscript|svg|iframe)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|br)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(stripped)
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

interface RssItem {
  title: string;
  link: string;
  publishedAt: Date;
  content: string;
}

function tag(block: string, name: string): string {
  const m = new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i').exec(block);
  return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : '';
}

function parseRss(xml: string): RssItem[] {
  return (xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [])
    .map((block) => ({
      title: decodeEntities(tag(block, 'title')),
      link: tag(block, 'link'),
      publishedAt: new Date(tag(block, 'pubDate')),
      content: tag(block, 'content:encoded') || tag(block, 'description'),
    }))
    .filter((i) => i.title && !Number.isNaN(i.publishedAt.getTime()));
}

const isFresh = (d: Date, now: Date) => now.getTime() - d.getTime() <= FRESH_DAYS * 86400000 && d.getTime() <= now.getTime() + 86400000;

/** Latest fishing-report post from a WordPress RSS feed that carries full content. */
function wordpressFeed(source: string, url: string) {
  return async (now: Date): Promise<SourceItem[]> => {
    const items = parseRss(await fetchText(url)).filter((i) => isFresh(i.publishedAt, now));
    return items.slice(0, 1).map((i) => ({
      source,
      title: i.title,
      publishedAt: i.publishedAt,
      text: htmlToText(i.content).slice(0, MAX_SOURCE_CHARS),
    }));
  };
}

/** Cabo Sportfishing Magazine: RSS only has teasers, so fetch the article pages for Cabo-area reports. */
async function caboSportfishingMagazine(now: Date): Promise<SourceItem[]> {
  const items = parseRss(await fetchText('https://cabosportfishingmagazine.com/rss.xml'))
    .filter((i) => isFresh(i.publishedAt, now))
    .filter((i) => /fishing report/i.test(i.title) && /(cabo|san jos|east cape|gordo|baja fishing report)/i.test(i.title))
    .slice(0, 2);
  const out: SourceItem[] = [];
  for (const i of items) {
    try {
      const html = await fetchText(i.link);
      const body = /<article[\s\S]*?<\/article>/i.exec(html)?.[0] ?? html;
      out.push({ source: 'Cabo Sportfishing Magazine', title: i.title, publishedAt: i.publishedAt, text: htmlToText(body).slice(0, MAX_SOURCE_CHARS) });
    } catch (error) {
      console.error('Area fleet report: article fetch failed', i.link, error);
    }
  }
  return out;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Lands End Charters weekly "Baja Catch Report" page (published Sunday evenings). */
async function landsEndWeekly(now: Date): Promise<SourceItem[]> {
  const text = htmlToText(await fetchText('https://www.landsendcharters.com/cabo-fishing-report')).replace(/\n/g, ' ');
  const m = /Week of ([A-Z][a-z]{2})[a-z]* (\d{1,2})\s*[–-]\s*(?:([A-Z][a-z]{2})[a-z]* )?(\d{1,2}), (\d{4})/.exec(text);
  if (!m) return [];
  const month = MONTHS.indexOf((m[3] ?? m[1]).toLowerCase());
  if (month < 0) return [];
  const weekEnd = new Date(Date.UTC(Number(m[5]), month, Number(m[4]), 23));
  if (!isFresh(weekEnd, now)) return [];
  const start = m.index;
  const endIdx = text.indexOf('Baja on Film', start);
  return [{
    source: 'Lands End Charters weekly report',
    title: m[0],
    publishedAt: weekEnd,
    text: text.slice(start, endIdx > start ? endIdx : start + MAX_SOURCE_CHARS).slice(0, MAX_SOURCE_CHARS),
  }];
}

/** Verified sources (see PR description). Each one fails independently. */
export const SOURCES: { name: string; fetch: (now: Date) => Promise<SourceItem[]> }[] = [
  { name: 'Gordo Banks Pangas (San José del Cabo)', fetch: wordpressFeed('Gordo Banks Pangas', 'https://gordobanks.com/category/fish-reports/feed/') },
  { name: 'San José del Cabo Sportfishing Charters', fetch: wordpressFeed('San José del Cabo Sportfishing Charters', 'https://sanjosedelcabosportfishingcharters.com/feed/') },
  { name: 'Cabo Sportfishing Magazine', fetch: caboSportfishingMagazine },
  { name: 'Lands End Charters weekly report', fetch: landsEndWeekly },
];

export async function fetchFreshReports(now = new Date()): Promise<{ items: SourceItem[]; errors: string[] }> {
  const results = await Promise.allSettled(SOURCES.map((s) => s.fetch(now)));
  const items: SourceItem[] = [];
  const errors: string[] = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') items.push(...r.value.filter((x) => x.text.length > 200));
    else errors.push(`${SOURCES[i].name}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`);
  });
  items.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  return { items, errors };
}

export function fingerprint(items: SourceItem[]): string {
  const key = items.map((i) => `${i.source}|${i.title}|${i.publishedAt.toISOString()}`).sort().join('\n');
  return createHash('sha256').update(key).digest('hex');
}

/** Today's date in Cabo (YYYY-MM-DD). */
export function caboToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: CABO_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

// ---------------------------------------------------------------- guard rails

/** Names of operators/boats seen in the sources plus generic "who caught it" patterns. */
const BANNED_PATTERNS: RegExp[] = [
  /\bcapt(ain)?\.?\s+[A-Z]/,
  /\baboard\b/i,
  /\bpisces\b/i,
  /\bpangas?\b/i,
  /\bsportfishing\b/i,
  /\bcharters\b/i,
  /lands end charters/i,
  /\bfleet\s+(of|from)\b/i,
  /\b(tag cabo|warrior|la dueña|big kahuna|lion heart|seaforth|polaris|rent money|gordo banks pangas)\b/i,
];

const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9°'\s]/g, ' ').split(/\s+/).filter(Boolean);

/** Returns a reason string if the summary breaks a rule, else null. */
export function checkSummary(summary: string, items: SourceItem[]): string | null {
  for (const p of BANNED_PATTERNS) if (p.test(summary)) return `mentions an operator, boat or captain (${p})`;
  const sourceText = ` ${items.map((i) => words(i.text).join(' ')).join(' ')} `;
  const w = words(summary);
  for (let i = 0; i + 8 <= w.length; i++) {
    const run = w.slice(i, i + 8).join(' ');
    if (sourceText.includes(` ${run} `)) return `copies source wording ("${run}")`;
  }
  return null;
}

// ---------------------------------------------------------------- Gemini

const PROMPT = `You write the "Fishing Reports Around Cabo" note for a Cabo San Lucas charter website.
Below are recent public fishing reports from other operators around Los Cabos (Cabo San Lucas, San José del Cabo, Gordo Banks, the East Cape and nearby Pacific/Sea of Cortez waters).

Write a short general summary (2 to 4 sentences, under 90 words) of what is happening in the waters around Cabo.
RULES — follow all of them:
- Use general terms only: which species are around, general areas or distances (e.g. "yellowtail spotted around the 20-mile point", "tuna on the banks off San José"), and water temperature or sea conditions if the reports mention them.
- NEVER name or hint at any boat, captain, crew member, angler, fleet, marina operator, charter company, website or publication. Do not use the words "captain", "aboard", "charters", "sportfishing" or "pangas".
- Do not give per-boat catch counts or say who caught what. General ranges like "a few", "good numbers" are fine.
- Use place names (banks, points, towns) only as fishing areas.
- Write in your own words. Do not copy phrases from the reports.
- Use ONLY facts stated in the reports. Do not guess, do not add species, places, temperatures or trends that are not in the text. If reports disagree, keep it general.
- Ignore tournament results, prize money, travel/marina news and anything outside the Los Cabos / East Cape area (e.g. Magdalena Bay, La Paz, Loreto, San Diego).
- Plain, friendly English. No emojis, no hype, no calls to book.

Return JSON: {"hasUsableInfo": boolean, "summary": string, "species": string[] (common names, Title Case, only species named in the reports for the Cabo area), "waterTemp": string or null (e.g. "80–84°F", only if stated)}.
If the reports contain no usable fishing information for the Cabo area, return hasUsableInfo false and an empty summary.`;

async function callGemini(apiKey: string, text: string): Promise<any> {
  let lastError: unknown;
  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text }] }],
          generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
        }),
        signal: AbortSignal.timeout(45000),
      });
      if (!res.ok) throw new Error(`Gemini ${model} HTTP ${res.status}`);
      const data = await res.json();
      const out = data?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text ?? '').join('') ?? '';
      return JSON.parse(out);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Gemini request failed');
}

/**
 * Summarize fresh reports. Returns null when there is nothing usable or the model
 * keeps breaking the rules (in which case nothing is stored).
 */
export async function summarizeReports(items: SourceItem[], apiKey: string): Promise<AreaFleetSummary | null> {
  if (!items.length) return null;
  const reports = items
    .map((i, n) => `--- REPORT ${n + 1} (published ${i.publishedAt.toISOString().slice(0, 10)}) ---\n${i.text}`)
    .join('\n\n');

  let feedback = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const json = await callGemini(apiKey, `${PROMPT}${feedback}\n\n${reports}`);
    if (!json?.hasUsableInfo || typeof json.summary !== 'string' || !json.summary.trim()) return null;
    const summary = json.summary.trim().replace(/\s+/g, ' ');
    const problem = checkSummary(summary, items);
    if (!problem) {
      const species: string[] = Array.isArray(json.species)
        ? Array.from(new Set<string>(json.species.filter((s: unknown) => typeof s === 'string' && s.trim()).map((s: string) => s.trim()))).slice(0, 12)
        : [];
      const waterTemp = typeof json.waterTemp === 'string' && json.waterTemp.trim() ? json.waterTemp.trim().slice(0, 40) : null;
      return { summary, species, waterTemp };
    }
    console.warn(`Area fleet summary rejected (attempt ${attempt + 1}): ${problem}`);
    feedback = `\n\nYOUR PREVIOUS DRAFT WAS REJECTED because it ${problem}. Rewrite it following every rule.`;
  }
  return null;
}
