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

export function randomToken(): string {
  // dostupné v Node 18+ i v prohlížeči
  return (
    globalThis.crypto?.randomUUID?.() ??
    Math.random().toString(36).slice(2) + Date.now().toString(36)
  );
}

// Okamžik, kdy se registrace uzavírá.
// Buď explicitní registrationDeadline, jinak den akce v startTime − 1 hodina.
export function registrationCloseAt(event: EventDoc): Date {
  if (event.registrationDeadline) {
    return new Date(event.registrationDeadline);
  }
  const [h, m] = event.startTime.split(":").map((x) => parseInt(x, 10));
  const start = new Date(`${event.date}T${pad(h)}:${pad(m || 0)}:00`);
  return new Date(start.getTime() - 60 * 60 * 1000);
}

export function isRegistrationClosed(event: EventDoc, now: Date = new Date()): boolean {
  return now.getTime() > registrationCloseAt(event).getTime();
}

export function isFull(event: EventDoc): boolean {
  return event.participantCount >= event.capacity;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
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
  const datum = `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
  const cas = event.endTime ? `${event.startTime}–${event.endTime}` : event.startTime;
  return `${datum} ${cas}, ${event.location}`;
}
