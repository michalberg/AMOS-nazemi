import "server-only";

// Načtení údajů pro novou akci ze stránky akce na webu (tlačítko „Načíst data“
// ve formuláři akce). Podporuje:
//  - kalendář NaZemi (nazemi.cz/kalendar/…): záznam akce z CMS Payload, který
//    stránka posílá v datech Next.js (název, začátek a konec, místo, popis),
//  - obecně stránky se strukturovanými daty schema.org Event (JSON-LD),
//  - jinak aspoň název a popis z meta značek.
// Všechny hodnoty jsou jen předvyplnění formuláře; admin je před uložením
// zkontroluje a upraví.

export interface ScrapedEventMetadata {
  name?: string;
  date?: string; // YYYY-MM-DD (místní čas Europe/Prague)
  endDate?: string; // YYYY-MM-DD, jen když akce končí jiný den
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  location?: string;
  description?: string; // prostý text, odstavce oddělené prázdným řádkem
  image?: string; // absolutní URL obrázku pro náhled při sdílení (og:image)
}

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
const TIME_ZONE = "Europe/Prague";

export async function fetchEventMetadata(url: string): Promise<ScrapedEventMetadata> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Neplatná URL.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Neplatná URL.");

  const res = await fetch(parsed.toString(), { headers: { "User-Agent": USER_AGENT }, cache: "no-store" });
  if (!res.ok) throw new Error(`Stránku se nepodařilo načíst (HTTP ${res.status}).`);
  const html = await res.text();
  const host = parsed.hostname.replace(/^www\./, "");
  const data = parsePage(html, host, parsed);
  // Obrázek pro náhled při sdílení: og:image stránky, jinak obrázek z JSON-LD.
  const image = absoluteUrl(metaContent(html, "og:image") ?? data.image, parsed);
  return { ...data, image };
}

function parsePage(html: string, host: string, parsed: URL): ScrapedEventMetadata {
  if (host === "nazemi.cz" && parsed.pathname.startsWith("/kalendar/")) {
    const slug = parsed.pathname.replace(/\/+$/, "").split("/").pop() ?? "";
    const data = parseNazemiKalendar(html, slug);
    if (data.name || data.date) return data;
  }
  const ld = parseJsonLdEvent(html);
  if (ld) return ld;
  return parseGeneric(html);
}

// Obsah meta značky podle property nebo name, v libovolném pořadí atributů.
function metaContent(html: string, key: string): string | undefined {
  const re = /<meta\b[^>]*>/gi;
  for (const m of Array.from(html.matchAll(re))) {
    const tag = m[0];
    const k = tag.match(/\b(?:property|name)=["']([^"']*)["']/i)?.[1];
    if (k?.toLowerCase() !== key) continue;
    const c = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1];
    if (c) return decodeEntities(c).trim();
  }
  return undefined;
}

function absoluteUrl(value: string | undefined, base: URL): string | undefined {
  if (!value) return undefined;
  try {
    const u = new URL(value, base);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

// ---------- nazemi.cz/kalendar/… (CMS Payload, Next.js) ----------

function parseNazemiKalendar(html: string, slug: string): ScrapedEventMetadata {
  const data = nextFlightData(html);
  const slugAt = data.indexOf(`"slug":${JSON.stringify(slug)}`);
  if (slugAt < 0) return {};
  // Záznam akce: startDate, endDate, tags, title, content, location, …, slug.
  const startAt = data.lastIndexOf('"startDate":', slugAt);
  if (startAt < 0) return {};
  const record = data.slice(startAt, slugAt);

  const start = readJsonAfter(record, '"startDate":');
  const end = readJsonAfter(record, '"endDate":');
  const contentAt = record.indexOf('"content":{"root":');
  // Název je těsně před obsahem (štítky před ním mají vlastní "title").
  const titleMatch = record.slice(0, contentAt >= 0 ? contentAt : undefined).match(/"title":("(?:[^"\\]|\\.)*")\s*,\s*$/);
  const name = titleMatch ? (JSON.parse(titleMatch[1]) as string) : undefined;
  const content = contentAt >= 0 ? readJsonAfter(record.slice(contentAt), '"content":') : undefined;
  const location = readJsonAfter(record, '"location":') as
    | { name?: string | null; city?: string | null; address?: string | null }
    | undefined;

  const result: ScrapedEventMetadata = { name: name?.trim() || undefined };
  if (typeof start === "string") {
    const s = localDateTime(start);
    if (s) {
      result.date = s.date;
      result.startTime = s.time;
    }
  }
  if (typeof end === "string") {
    const e = localDateTime(end);
    if (e) {
      result.endTime = e.time;
      if (result.date && e.date !== result.date) result.endDate = e.date;
    }
  }
  if (location && typeof location === "object") {
    const parts = [location.name, location.address, location.city]
      .map((p) => (typeof p === "string" ? p.trim() : ""))
      .filter(Boolean);
    // Město nepřidávat, pokud už je součástí názvu místa.
    const unique = parts.filter((p, i) => !parts.slice(0, i).some((prev) => prev.includes(p)));
    if (unique.length) result.location = unique.join(", ");
  }
  if (content && typeof content === "object") {
    const text = lexicalToText((content as { root?: LexicalNode }).root);
    if (text) result.description = text;
  }
  return result;
}

// Data, která Next.js (App Router) posílá ve skriptech self.__next_f.push([1,"…"]).
function nextFlightData(html: string): string {
  const parts: string[] = [];
  const re = /self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g;
  for (const m of Array.from(html.matchAll(re))) {
    try {
      parts.push(JSON.parse(m[1]) as string);
    } catch {
      // poškozený kus přeskočit
    }
  }
  return parts.join("");
}

// Přečte jednu hodnotu JSON (objekt, pole, řetězec, číslo, null) za klíčem.
function readJsonAfter(text: string, key: string): unknown {
  const at = text.indexOf(key);
  if (at < 0) return undefined;
  let i = at + key.length;
  while (/\s/.test(text[i] ?? "")) i++;
  const end = jsonValueEnd(text, i);
  if (end < 0) return undefined;
  try {
    return JSON.parse(text.slice(i, end));
  } catch {
    return undefined;
  }
}

function jsonValueEnd(text: string, start: number): number {
  const first = text[start];
  if (first === '"') {
    for (let i = start + 1; i < text.length; i++) {
      if (text[i] === "\\") i++;
      else if (text[i] === '"') return i + 1;
    }
    return -1;
  }
  if (first === "{" || first === "[") {
    let depth = 0;
    for (let i = start; i < text.length; i++) {
      const c = text[i];
      if (c === '"') {
        const e = jsonValueEnd(text, i);
        if (e < 0) return -1;
        i = e - 1;
      } else if (c === "{" || c === "[") depth++;
      else if (c === "}" || c === "]") {
        depth--;
        if (depth === 0) return i + 1;
      }
    }
    return -1;
  }
  const m = text.slice(start).match(/^(null|true|false|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/);
  return m ? start + m[0].length : -1;
}

// ---------- formátovaný text Lexical (CMS Payload) → prostý text ----------

interface LexicalNode {
  type?: string;
  text?: string;
  tag?: string;
  listType?: string;
  children?: LexicalNode[];
}

function lexicalToText(root: LexicalNode | undefined): string {
  if (!root?.children) return "";
  const blocks: string[] = [];
  for (const node of root.children) {
    if (node.type === "list") {
      const items = (node.children ?? []).map((li) => `– ${inlineText(li).trim()}`);
      blocks.push(items.join("\n"));
    } else {
      blocks.push(inlineText(node).trim());
    }
  }
  return blocks
    .filter((b) => b !== "")
    .join("\n\n")
    .trim();
}

function inlineText(node: LexicalNode): string {
  if (node.type === "linebreak") return "\n";
  if (typeof node.text === "string") return node.text;
  return (node.children ?? []).map(inlineText).join("");
}

// ---------- schema.org Event (JSON-LD) ----------

function parseJsonLdEvent(html: string): ScrapedEventMetadata | null {
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const m of Array.from(html.matchAll(re))) {
    let json: unknown;
    try {
      json = JSON.parse(m[1].trim());
    } catch {
      continue;
    }
    const event = findEvent(json);
    if (!event) continue;
    const result: ScrapedEventMetadata = {
      name: typeof event.name === "string" ? decodeEntities(event.name).trim() : undefined,
      description:
        typeof event.description === "string" ? decodeEntities(stripTags(event.description)).trim() : undefined,
    };
    const s = typeof event.startDate === "string" ? localDateTime(event.startDate) : null;
    const e = typeof event.endDate === "string" ? localDateTime(event.endDate) : null;
    if (s) {
      result.date = s.date;
      if (/T\d/.test(String(event.startDate))) result.startTime = s.time;
    }
    if (e) {
      if (/T\d/.test(String(event.endDate))) result.endTime = e.time;
      if (result.date && e.date !== result.date) result.endDate = e.date;
    }
    result.location = jsonLdLocation(event.location);
    result.image = jsonLdImage(event.image);
    return result;
  }
  return null;
}

type JsonObject = Record<string, unknown>;

function findEvent(json: unknown): JsonObject | null {
  if (Array.isArray(json)) {
    for (const item of json) {
      const found = findEvent(item);
      if (found) return found;
    }
    return null;
  }
  if (json && typeof json === "object") {
    const obj = json as JsonObject;
    const type = obj["@type"];
    const types = Array.isArray(type) ? type : [type];
    if (types.some((t) => typeof t === "string" && /Event$/.test(t))) return obj;
    if (obj["@graph"]) return findEvent(obj["@graph"]);
  }
  return null;
}

function jsonLdLocation(loc: unknown): string | undefined {
  if (!loc) return undefined;
  if (typeof loc === "string") return loc.trim() || undefined;
  if (Array.isArray(loc)) return jsonLdLocation(loc[0]);
  const obj = loc as JsonObject;
  const parts: string[] = [];
  if (typeof obj.name === "string") parts.push(obj.name);
  const addr = obj.address;
  if (typeof addr === "string") parts.push(addr);
  else if (addr && typeof addr === "object") {
    const a = addr as JsonObject;
    for (const k of ["streetAddress", "addressLocality"]) if (typeof a[k] === "string") parts.push(a[k] as string);
  }
  const unique = parts.map((p) => p.trim()).filter((p, i, arr) => p && !arr.slice(0, i).some((x) => x.includes(p)));
  return unique.length ? unique.join(", ") : undefined;
}

function jsonLdImage(img: unknown): string | undefined {
  if (!img) return undefined;
  if (typeof img === "string") return img;
  if (Array.isArray(img)) return jsonLdImage(img[0]);
  const url = (img as JsonObject).url;
  return typeof url === "string" ? url : undefined;
}

// ---------- obecná stránka ----------

function parseGeneric(html: string): ScrapedEventMetadata {
  const og = (p: string) =>
    html.match(new RegExp(`<meta[^>]+property=["']og:${p}["'][^>]+content=["']([^"']*)["']`, "i"))?.[1];
  const title = og("title") ?? html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
  const description =
    og("description") ?? html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1];
  return {
    name: title ? decodeEntities(title).trim() : undefined,
    description: description ? decodeEntities(description).trim() : undefined,
  };
}

// ---------- pomocné ----------

// ISO datum/čas → místní datum a čas v Praze. Samotné datum (YYYY-MM-DD) se
// bere tak, jak je.
function localDateTime(iso: string): { date: string; time: string } | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return { date: iso, time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value])
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function stripTags(html: string): string {
  return html
    .replace(/<(br|\/p|\/li|\/h[1-6])[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n");
}

function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}
