import "server-only";
import { listOpjakEvents } from "./events";
import { listAllRegistrations } from "./registrations";
import { listOutputItems } from "./outputs";
import { listCommunitySnapshots, listSeriesRuns } from "./plneni";
import type { ReportingData } from "./reporting";

// Načte vše potřebné pro indikátory, SDP a kontrolu před ZoR (jen akce OP JAK).
export async function loadReportingData(): Promise<ReportingData> {
  const [events, registrations, outputItems, seriesRuns, snapshots] = await Promise.all([
    listOpjakEvents(),
    listAllRegistrations(),
    listOutputItems(),
    listSeriesRuns(),
    listCommunitySnapshots(),
  ]);
  return { events, registrations, outputItems, seriesRuns, snapshots };
}

// Dnešní datum v českém čase (UTC by mezi půlnocí a 1–2 h ráno vracelo včerejšek).
export function todayIso(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function parsePeriod(params: { od?: string; do?: string }): { from: string | null; to: string } {
  const to = params.do && ISO.test(params.do) ? params.do : todayIso();
  const from = params.od && ISO.test(params.od) && params.od <= to ? params.od : null;
  return { from, to };
}
