// Pomocné funkce nad výstupy projektu (src/config/projekt.ts). Bez
// "server-only" – používají je i klientské formuláře.

import { ZOR_SCHEDULE, ZPP_OUTPUTS, type ZppOutputConfig } from "@/config/projekt";
import { assertValidConfig } from "@/config/validate";
import type { EventDoc } from "./types";

// Chybná konfigurace zastaví build/start s popisem problému.
assertValidConfig();

export const OUTPUTS: readonly ZppOutputConfig[] = ZPP_OUTPUTS;

const byId = new Map(OUTPUTS.map((o) => [o.id, o]));

export function getOutput(id: string): ZppOutputConfig | undefined {
  return byId.get(id);
}

// Výstup komunity s veřejným registračním formulářem (/klimadiscord), pokud je.
export function communitySignupOutput(): ZppOutputConfig | undefined {
  return OUTPUTS.find((o) => o.kind === "komunita" && o.communitySignup);
}

// Série = výstup tvořený více dílčími akcemi/díly, který se do 510 172 počítá
// jako 1 akce až po ručním uzavření. Ručně se uzavírá i komunita (Discord) –
// nemá jednotlivé akce, započítá se jako realizovaná k datu, které se zadá.
// NaZemi: obsahový výstup s unitsPerRun = 1 (každý díl je samostatná akce)
// se neuzavírá, každý díl se započítá k datu zveřejnění (viz buildPlneni).
export function needsManualCompletion(o: ZppOutputConfig): boolean {
  return o.unitsPerRun > 1 || o.kind === "komunita";
}

// Rysy projektu pro texty v administraci: texty o sériích, komunitě, videích
// nebo online docházce se zobrazí jen projektům, které je mají (NaZemi má jen
// samostatné prezenční akce a samostatné díly).
export const PROJECT_HAS_SERIES = OUTPUTS.some((o) => o.kind !== "komunita" && o.unitsPerRun > 1);
export const PROJECT_HAS_COMMUNITY = OUTPUTS.some((o) => o.kind === "komunita");
export const PROJECT_HAS_MEDIA = OUTPUTS.some((o) => o.kind === "obsah" && !!o.durationMinutes);

// Akce s více běhy série (např. 2 × 6 webinářů) – u akce se vybírá číslo běhu.
export function hasMultipleSeriesRuns(o: ZppOutputConfig): boolean {
  return o.runs > 1 && needsManualCompletion(o);
}

// Text "Druh a číslo výstupu" (prezenční listina, přehledy).
export function outputDisplayName(o: ZppOutputConfig): string {
  return `${o.label} (${o.code})`;
}

export function totalRunsTarget(): number {
  return OUTPUTS.reduce((s, o) => s + o.runs, 0);
}

// Datum, ke kterému se samostatná akce započítá do 510 172: u vícedenní akce
// datum konce (až skončí), jinak den konání. null = vícedenní akce bez konce.
export function eventCountDate(e: Pick<EventDoc, "eventType" | "date" | "endDate">): string | null {
  const o = getOutput(e.eventType);
  if (o?.multiDay) return e.endDate ?? null;
  return e.date;
}

// ---------- sledovaná období ZoR ----------

export interface ZorPeriod {
  number: number; // pořadové číslo ZoR
  from: string;
  to: string;
}

function lastDayOfMonth(y: number, m: number): string {
  const d = new Date(Date.UTC(y, m, 0)); // m = 1..12 → den 0 dalšího měsíce
  return d.toISOString().slice(0, 10);
}

// Konec 1. sledovaného období: z konfigurace, jinak poslední den měsíce
// po periodMonths měsících od začátku projektu (start 1. 4. + 6 → 30. 9.).
export function firstZorPeriodEnd(): string {
  const { projectStart, firstPeriodEnd, periodMonths, projectEnd } = ZOR_SCHEDULE;
  if (firstPeriodEnd) return firstPeriodEnd;
  const [sy, sm] = projectStart.split("-").map(Number);
  const total = sm - 1 + periodMonths; // měsíce od ledna roku začátku
  const end = lastDayOfMonth(sy + Math.floor((total - 1) / 12), ((total - 1) % 12) + 1);
  return end < projectEnd ? end : projectEnd;
}

export function zorPeriods(): ZorPeriod[] {
  const { projectStart, periodMonths, projectEnd } = ZOR_SCHEDULE;
  const firstPeriodEnd = firstZorPeriodEnd();
  const periods: ZorPeriod[] = [{ number: 1, from: projectStart, to: firstPeriodEnd }];
  let [y, m] = firstPeriodEnd.split("-").map(Number);
  while (periods[periods.length - 1].to < projectEnd) {
    const prevTo = periods[periods.length - 1].to;
    const fromDate = new Date(`${prevTo}T12:00:00Z`);
    fromDate.setUTCDate(fromDate.getUTCDate() + 1);
    m += periodMonths;
    while (m > 12) {
      m -= 12;
      y += 1;
    }
    const to = lastDayOfMonth(y, m);
    periods.push({
      number: periods.length + 1,
      from: fromDate.toISOString().slice(0, 10),
      to: to < projectEnd ? to : projectEnd,
    });
  }
  return periods;
}

// Pořadové číslo ZoR, do jejíhož sledovaného období datum spadá.
export function zorNumberForDate(date: string): number | null {
  const p = zorPeriods().find((x) => date >= x.from && date <= x.to);
  return p ? p.number : null;
}

export function seriesRunKey(outputId: string, run: number): string {
  return `${outputId}__${run}`;
}

// Délka akce v minutách z času začátku a konce (stejný den); null bez konce.
export function eventDurationMinutes(e: Pick<EventDoc, "startTime" | "endTime">): number | null {
  if (!e.endTime) return null;
  const toMin = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const diff = toMin(e.endTime) - toMin(e.startTime);
  return diff > 0 ? diff : null;
}

export type DurationCheck = "ok" | "kratsi" | "delsi";

// Porovná délku dílčí akce/dílu s rozsahem dle ZPP.
export function checkDuration(o: ZppOutputConfig, minutes: number): DurationCheck | null {
  if (!o.durationMinutes) return null;
  if (minutes < o.durationMinutes.min) return "kratsi";
  if (o.durationMinutes.max !== undefined && minutes > o.durationMinutes.max) return "delsi";
  return "ok";
}

export function formatDurationRange(o: ZppOutputConfig): string {
  const d = o.durationMinutes;
  if (!d) return "";
  if (d.max === undefined) return `alespoň ${formatMinutes(d.min)}`;
  if (d.max === d.min) return formatMinutes(d.min);
  return `${formatMinutes(d.min)}–${formatMinutes(d.max)}`;
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
