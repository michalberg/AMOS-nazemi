import "server-only";
import type { OutputSeriesType } from "./types";

export interface ScrapedOutputMetadata {
  title?: string;
  description?: string;
  author?: string;
  date?: string; // YYYY-MM-DD
}

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

export async function fetchOutputMetadata(url: string, seriesType: OutputSeriesType): Promise<ScrapedOutputMetadata> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Neplatná URL.");
  }

  const res = await fetch(parsed.toString(), {
    headers: { "User-Agent": USER_AGENT },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Stránku se nepodařilo načíst (HTTP ${res.status}).`);
  }
  const html = await res.text();
  const host = parsed.hostname.replace(/^www\./, "");

  if (host === "youtube.com" || host === "youtu.be" || host === "m.youtube.com") {
    return parseYoutube(html);
  }
  if (host === "faktaoklimatu.cz" && seriesType === "graficky-explainer") {
    return parseExplainer(html);
  }
  if (host === "2050podcast.cz" && seriesType === "podcast") {
    return parsePodcast(html);
  }
  return parseGeneric(html);
}

// --- YouTube (video explainer) ---
function parseYoutube(html: string): ScrapedOutputMetadata {
  const title = matchOne(html, /<meta itemprop="name" content="([^"]*)"/);
  const description = matchOne(html, /<meta itemprop="description" content="([^"]*)"/);
  const author = matchOne(html, /<link itemprop="name" content="([^"]*)"/);
  const rawDate =
    matchOne(html, /<meta itemprop="datePublished" content="([^"]*)"/) ??
    matchOne(html, /<meta itemprop="uploadDate" content="([^"]*)"/);
  return {
    title: decodeEntities(title),
    description: decodeEntities(description),
    author: decodeEntities(author),
    date: rawDate ? rawDate.slice(0, 10) : undefined,
  };
}

// --- faktaoklimatu.cz/explainery/... (grafický explainer) ---
function parseExplainer(html: string): ScrapedOutputMetadata {
  const title = matchOne(html, /<meta property="og:title" content="([^"]*)"/);
  const perex = matchOne(html, /<p class="perex">([\s\S]*?)<\/p>/);
  const dateRaw = matchOne(html, /<div class="date">\s*([\d.\s]+?)\s*<\/div>/);
  const authorsBlock = matchOne(html, /<div class="authors-major">([\s\S]*?)<\/div>\s*<\/div>/);
  const authorNames = authorsBlock
    ? Array.from(authorsBlock.matchAll(/<span class="name">([\s\S]*?)<\/span>/g)).map((m) =>
        decodeEntities(stripTags(m[1]))
      )
    : [];

  return {
    title: decodeEntities(title),
    description: perex ? decodeEntities(stripTags(perex)) : undefined,
    author: authorNames.length ? authorNames.join(", ") : undefined,
    date: dateRaw ? parseDottedDate(dateRaw) : undefined,
  };
}

// --- 2050podcast.cz/epizody/... (podcast) ---
function parsePodcast(html: string): ScrapedOutputMetadata {
  const title = matchOne(html, /<meta property="og:title" content="([^"]*)"/);
  const description = matchOne(html, /<meta name="description" content="([^"]*)"/);
  const dateBlock = matchOne(html, /<p class="text-muted">([\s\S]*?)<\/p>/);
  const guestsBlock = matchOne(html, /<h3>\s*Hosté\s*<\/h3>\s*<ul>([\s\S]*?)<\/ul>/);
  const guestNames = guestsBlock
    ? Array.from(guestsBlock.matchAll(/<li>([\s\S]*?)<\/li>/g)).map((m) =>
        decodeEntities(stripTags(m[1])).replace(/\s*\([^)]*\)\s*$/, "").trim()
      )
    : [];

  return {
    title: decodeEntities(title),
    description: decodeEntities(description),
    author: guestNames.length ? guestNames.join(", ") : undefined,
    date: dateBlock ? parseCzechTextDate(stripTags(dateBlock)) : undefined,
  };
}

// --- obecný fallback (Open Graph / Twitter card) ---
function parseGeneric(html: string): ScrapedOutputMetadata {
  const title =
    matchOne(html, /<meta property="og:title" content="([^"]*)"/) ??
    matchOne(html, /<meta name="twitter:title" content="([^"]*)"/) ??
    matchOne(html, /<title>([^<]*)<\/title>/);
  const description =
    matchOne(html, /<meta property="og:description" content="([^"]*)"/) ??
    matchOne(html, /<meta name="description" content="([^"]*)"/);

  return {
    title: decodeEntities(title),
    description: decodeEntities(description),
  };
}

// --- helpery ---

function matchOne(html: string, re: RegExp): string | undefined {
  const m = html.match(re);
  return m ? m[1] : undefined;
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeEntities(text: string): string;
function decodeEntities(text: string | undefined): string | undefined;
function decodeEntities(text: string | undefined): string | undefined {
  if (text === undefined) return undefined;
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&hellip;/g, "…")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
}

// "15. 6. 2026" → "2026-06-15"
function parseDottedDate(raw: string): string | undefined {
  const m = raw.match(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
  if (!m) return undefined;
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

const CZECH_MONTHS: Record<string, number> = {
  leden: 1,
  ledna: 1,
  unor: 2,
  unora: 2,
  brezen: 3,
  brezna: 3,
  duben: 4,
  dubna: 4,
  kveten: 5,
  kvetna: 5,
  cerven: 6,
  cervna: 6,
  cervenec: 7,
  cervence: 7,
  srpen: 8,
  srpna: 8,
  zari: 9,
  rijen: 10,
  rijna: 10,
  listopad: 11,
  listopadu: 11,
  prosinec: 12,
  prosince: 12,
};

function normalizeWord(word: string): string {
  return word
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

// "19. srpen 2026" → "2026-08-19"
function parseCzechTextDate(raw: string): string | undefined {
  const m = raw.match(/(\d{1,2})\.\s*([a-zA-Zá-žÁ-Ž]+)\s*(\d{4})/);
  if (!m) return undefined;
  const [, d, monthWord, y] = m;
  const month = CZECH_MONTHS[normalizeWord(monthWord)];
  if (!month) return undefined;
  return `${y}-${String(month).padStart(2, "0")}-${d.padStart(2, "0")}`;
}
