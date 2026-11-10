import "server-only";
import { listOpjakEvents } from "./events";
import { listAllRegistrations } from "./registrations";
import { listOutputItems } from "./outputs";
import { listCommunitySnapshots, listSeriesRuns } from "./plneni";
import { listGoodPractices } from "./goodPractice";
import { listCommunityMembers } from "./communityMembers";
import type { ReportingData } from "./reporting";
import { zorPeriods } from "./zpp";

// Načte vše potřebné pro indikátory, SDP a kontrolu před ZoR (jen akce OP JAK).
export async function loadReportingData(): Promise<ReportingData> {
  const [events, registrations, outputItems, seriesRuns, snapshots, goodPractices, communityMembers] =
    await Promise.all([
      listOpjakEvents(),
      listAllRegistrations(),
      listOutputItems(),
      listSeriesRuns(),
      listCommunitySnapshots(),
      listGoodPractices(),
      listCommunityMembers(),
    ]);
  return { events, registrations, outputItems, seriesRuns, snapshots, goodPractices, communityMembers };
}

// Dnešní datum v českém čase (UTC by mezi půlnocí a 1–2 h ráno vracelo včerejšek).
export function todayIso(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

// Bez parametrů = aktuální sledované období ZoR (od jeho začátku do dneška),
// s volbou defaultFromStart = od začátku projektu do dneška (SDP se vykazují
// kumulativně). Parametr od= prázdný (od=) = od začátku projektu.
export function parsePeriod(
  params: { od?: string; do?: string },
  options: { defaultFromStart?: boolean } = {}
): { from: string | null; to: string } {
  const today = todayIso();
  if (params.od === undefined && params.do === undefined) {
    if (options.defaultFromStart) return { from: null, to: today };
    const current = zorPeriods().find((p) => today >= p.from && today <= p.to);
    return { from: current?.from ?? null, to: today };
  }
  // Konec období nejdéle dnes: k budoucímu datu by se započítali přihlášení
  // na akce, které ještě neproběhly.
  const to = params.do && ISO.test(params.do) && params.do < today ? params.do : today;
  const from = params.od && ISO.test(params.od) && params.od <= to ? params.od : null;
  return { from, to };
}
