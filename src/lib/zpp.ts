// Pomocné funkce nad výstupy projektu (src/config/projekt.ts). Bez
// "server-only" – používají je i klientské formuláře.

import { ZPP_OUTPUTS, type ZppOutputConfig } from "@/config/projekt";
import type { EventDoc } from "./types";

export const OUTPUTS: readonly ZppOutputConfig[] = ZPP_OUTPUTS;

const byId = new Map(OUTPUTS.map((o) => [o.id, o]));

export function getOutput(id: string): ZppOutputConfig | undefined {
  return byId.get(id);
}

// Série = výstup tvořený více dílčími akcemi/díly, který se do 510 172 počítá
// jako 1 akce až po ručním uzavření. Ručně se uzavírá i komunita (Discord) –
// nemá jednotlivé akce, započítá se jako realizovaná k datu, které se zadá.
export function needsManualCompletion(o: ZppOutputConfig): boolean {
  return o.unitsPerRun > 1 || o.kind !== "akce" || !!o.manualCompletion;
}

// Akce s více běhy (např. 2 × 6 webinářů, 2 běhy Akademie) – u akce se vybírá
// číslo běhu, ke kterému patří.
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
