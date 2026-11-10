import type { EventDoc } from "./types";

// Převod názvu na URL slug (bez diakritiky)
const DIACRITICS = /[̀-ͯ]/g;

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// Normalizovaný klíč jména: bez diakritiky, malými písmeny, tokeny seřazené
// (nezáleží na pořadí jméno/příjmení). Slouží k „měkkému" párování osob podle
// jména, když email chybí nebo se liší (Zoom report, indikátory).
export function nameKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(" ");
}

// Barva progress baru podle procenta plnění cíle (indikátory, výstupy).
export function progressColor(pct: number): string {
  if (pct >= 100) return "bg-green-500";
  if (pct >= 80) return "bg-accent";
  if (pct >= 50) return "bg-amber-400";
  return "bg-red-400";
}

export function randomToken(): string {
  // dostupné v Node 18+ i v prohlížeči
  return (
    globalThis.crypto?.randomUUID?.() ??
    Math.random().toString(36).slice(2) + Date.now().toString(36)
  );
}

export const EVENT_TIME_ZONE = "Europe/Prague";

// Zjistí posun dané časové zóny (v ms) pro konkrétní okamžik – kvůli letnímu času.
function tzOffsetMs(instant: number): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: EVENT_TIME_ZONE,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const m: Record<string, string> = {};
  for (const p of dtf.formatToParts(new Date(instant))) m[p.type] = p.value;
  const asUTC = Date.UTC(
    +m.year,
    +m.month - 1,
    +m.day,
    m.hour === "24" ? 0 : +m.hour,
    +m.minute,
    +m.second
  );
  return asUTC - instant;
}

// Vezme nástěnný čas (YYYY,MM,DD,HH,mm) a vrátí Date v daném okamžiku,
// jako by šlo o čas v zóně Europe/Prague (nezávisle na zóně serveru).
function pragueWallClock(y: number, mo: number, d: number, h: number, mi: number): Date {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  return new Date(guess - tzOffsetMs(guess));
}

// Hodnota z <input type="datetime-local"> nemá zónu → bereme ji jako pražský čas.
// Pokud už zóna v řetězci je (Z nebo ±hh:mm), parsujeme standardně.
export function parseEventDateTime(s: string): Date {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  const hasTz = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(s);
  if (m && !hasTz) return pragueWallClock(+m[1], +m[2], +m[3], +m[4], +m[5]);
  return new Date(s);
}

// Okamžik začátku akce (pražský čas).
export function eventStartAt(event: Pick<EventDoc, "date" | "startTime">): Date {
  const [h, m] = event.startTime.split(":").map((x) => parseInt(x, 10));
  const [y, mo, d] = event.date.split("-").map((x) => parseInt(x, 10));
  return pragueWallClock(y, mo, d, h || 0, m || 0);
}

export function hasEventStarted(event: Pick<EventDoc, "date" | "startTime">, now: Date = new Date()): boolean {
  return now.getTime() >= eventStartAt(event).getTime();
}

// Okamžik, kdy se registrace uzavírá.
// Buď explicitní registrationDeadline, jinak den akce v startTime − 1 hodina.
export function registrationCloseAt(event: EventDoc): Date {
  if (event.registrationDeadline) {
    return parseEventDateTime(event.registrationDeadline);
  }
  const [h, m] = event.startTime.split(":").map((x) => parseInt(x, 10));
  const [y, mo, d] = event.date.split("-").map((x) => parseInt(x, 10));
  const start = pragueWallClock(y, mo, d, h, m || 0);
  return new Date(start.getTime() - 60 * 60 * 1000);
}

export function isRegistrationClosed(event: EventDoc, now: Date = new Date()): boolean {
  return now.getTime() > registrationCloseAt(event).getTime();
}

export function isFull(event: EventDoc): boolean {
  return event.participantCount >= event.capacity;
}

// Formát datumu/času pro zobrazení (cs-CZ), včetně dne v týdnu
export function formatEventDate(event: EventDoc): string {
  const d = new Date(`${event.date}T00:00:00`);
  const datum = d.toLocaleDateString("cs-CZ", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  if (event.endDate && event.endDate !== event.date) {
    const e = new Date(`${event.endDate}T00:00:00`);
    const konec = e.toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" });
    return `${capitalize(datum)} – ${konec}, začátek ${event.startTime}`;
  }
  const cas = event.endTime
    ? `${event.startTime} – ${event.endTime}`
    : `od ${event.startTime}`;
  return `${capitalize(datum)}, ${cas}`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Kompaktní formát "11.6.2026 14:00–18:00, místo" pro prezenční listinu
export function formatDateTimePlace(event: EventDoc): string {
  const d = new Date(`${event.date}T00:00:00`);
  let datum = `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
  if (event.endDate && event.endDate !== event.date) {
    const e = new Date(`${event.endDate}T00:00:00`);
    datum += `–${e.getDate()}.${e.getMonth() + 1}.${e.getFullYear()}`;
  }
  const cas = event.endTime ? `${event.startTime}–${event.endTime}` : event.startTime;
  return `${datum} ${cas}, ${event.location}`;
}
