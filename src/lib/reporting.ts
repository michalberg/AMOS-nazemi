// Výpočty pro vykazování ve Zprávě o realizaci (ZoR): osvětové akce pro
// indikátor 510 172, osoby pro 525 105, plnění výstupů ZPP a stav komunity.
// Čisté funkce bez přístupu k databázi – data načítá lib/reportingData.ts.
//
// Pravidla (SPpŽP výzvy 02_24_038, kap. 7.8; připomínky ŘO k 1. ZoR):
//  - 510 172: samostatná akce se započítá k datu konání, série (a komunita)
//    jako 1 akce k datu ručního uzavření. Vykazuje se přírůstek za období
//    a kumulativní hodnota.
//  - 525 105: unikátní osoby, každá jen jednou za projekt; osoba patří do
//    přírůstku toho období, ve kterém se poprvé zúčastnila akce. Vykazuje se
//    průběžně, bez ohledu na to, zda je série, do které akce patří, uzavřená.

import type { ZppOutputConfig } from "@/config/projekt";
import { eventCountDate, getOutput, needsManualCompletion, OUTPUTS, seriesRunKey } from "./zpp";
import { nameKey } from "./utils";
import type {
  AgeCategory,
  AgeTargetGroup,
  CommunityMemberDoc,
  CommunitySnapshotDoc,
  EventDoc,
  GoodPracticeDoc,
  OutputItemDoc,
  RegistrationDoc,
  SeriesRunDoc,
} from "./types";

export interface ReportingData {
  events: EventDoc[]; // jen akce OP JAK
  registrations: RegistrationDoc[];
  outputItems: OutputItemDoc[];
  seriesRuns: SeriesRunDoc[];
  snapshots: CommunitySnapshotDoc[];
  goodPractices?: GoodPracticeDoc[];
  communityMembers?: CommunityMemberDoc[];
}

// Datum (YYYY-MM-DD, pražský čas) z epoch ms.
export function pragueDate(ms: number): string {
  return new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
}

// ---------- osoby ----------

// Klíč pro párování téže osoby napříč akcemi: e-mail a jméno, bez e-mailu
// (typicky prezenční listina z offline akce) jen jméno. Jméno je v klíči
// i u e-mailu, protože jednu adresu může sdílet víc lidí (pár, rodina) –
// každý se pak počítá zvlášť. Stejnou osobu pod dvěma e-maily nebo s jinak
// zapsaným jménem hlásí Kontrola ZoR.
export function personKey(r: Pick<RegistrationDoc, "email" | "firstName" | "lastName">): string {
  const email = r.email.trim().toLowerCase();
  const name = nameKey(`${r.firstName} ${r.lastName}`);
  if (email) return `email:${email}|${name}`;
  return `name:${name}`;
}

// Datum účasti na akci pro 525 105: stejné jako datum započtení akce do
// 510 172 (u vícedenní akce konec), aby osoby i akce patřily do téhož období.
function participationDate(e: EventDoc): string | null {
  return eventCountDate(e);
}

// Účastníci (status participant) po akcích – jen akce OP JAK.
export function participantsByEvent(data: ReportingData): Map<string, RegistrationDoc[]> {
  const ids = new Set(data.events.map((e) => e.id));
  const map = new Map<string, RegistrationDoc[]>();
  for (const r of data.registrations) {
    if (r.status !== "participant" || !ids.has(r.eventId)) continue;
    const list = map.get(r.eventId) ?? [];
    list.push(r);
    map.set(r.eventId, list);
  }
  return map;
}

export function outputReachTotal(item: Pick<OutputItemDoc, "reach">): number {
  return (item.reach ?? []).reduce((sum, r) => sum + (r.count || 0), 0);
}

// ---------- komunita ----------

export function communityCountAt(
  snapshots: CommunitySnapshotDoc[],
  outputId: string,
  asOf: string
): CommunitySnapshotDoc | null {
  let last: CommunitySnapshotDoc | null = null;
  for (const s of snapshots) {
    if (s.outputId !== outputId || s.date > asOf) continue;
    if (!last || s.date >= last.date) last = s;
  }
  return last;
}

// ---------- plnění výstupů a osvětové akce ----------

export interface RunStatus {
  run: number;
  units: number; // realizované dílčí akce/díly k datu
  firstDate?: string;
  lastDate?: string;
  completedDate?: string; // uzavřeno k datu (jen pokud completedDate ≤ asOf)
  note?: string;
}

export interface OutputPlneni {
  output: ZppOutputConfig;
  units: number; // realizované dílčí akce/díly celkem k datu
  unitsPlanned: number; // runs × unitsPerRun
  akce: number; // započítané osvětové akce (510 172) k datu
  runs: RunStatus[]; // běhy série (jen u výstupů s ručním uzavřením)
  community: CommunitySnapshotDoc | null; // jen u komunity
}

export interface OsvetovaAkce {
  key: string;
  output: ZppOutputConfig;
  run?: number;
  title: string;
  date: string; // datum, ke kterému se akce započítá (konání / uzavření série)
  firstDate?: string;
  lastDate?: string;
  units: number;
  eventIds: string[];
  itemIds: string[];
  persons: number; // unikátní účastníci (u komunity počet členů)
  reach: number; // dosah dílů (obsah)
  ageGroup: AgeTargetGroup;
}

interface Unit {
  outputId: string;
  run: number;
  date: string;
  event?: EventDoc;
  item?: OutputItemDoc;
}

function collectUnits(data: ReportingData, asOf: string): Unit[] {
  const units: Unit[] = [];
  for (const e of data.events) {
    // Vícedenní akce se započítá až k datu konce; bez konce se zatím nepočítá.
    const date = eventCountDate(e);
    if (!date || date > asOf) continue;
    units.push({ outputId: e.eventType, run: e.seriesRun ?? 1, date, event: e });
  }
  for (const item of data.outputItems) {
    if (item.date > asOf) continue;
    units.push({ outputId: item.seriesType, run: 1, date: item.date, item });
  }
  return units;
}

function combinedAgeGroup(groups: (AgeTargetGroup | undefined)[], fallback: AgeTargetGroup): AgeTargetGroup {
  const set = new Set(groups.filter((g): g is AgeTargetGroup => !!g));
  if (set.size === 1) return Array.from(set)[0];
  if (set.size > 1) return "vsechny-kategorie";
  return fallback;
}

function uniquePersons(eventIds: string[], byEvent: Map<string, RegistrationDoc[]>): number {
  const keys = new Set<string>();
  for (const id of eventIds) for (const r of byEvent.get(id) ?? []) keys.add(personKey(r));
  return keys.size;
}

export interface PlneniResult {
  outputs: OutputPlneni[];
  akce: OsvetovaAkce[]; // započítané osvětové akce k datu, seřazené podle data
}

export function buildPlneni(data: ReportingData, asOf: string): PlneniResult {
  const byEvent = participantsByEvent(data);
  const units = collectUnits(data, asOf);
  const runDocs = new Map(data.seriesRuns.map((r) => [seriesRunKey(r.outputId, r.run), r]));

  const outputs: OutputPlneni[] = [];
  const akce: OsvetovaAkce[] = [];

  for (const output of OUTPUTS) {
    const own = units.filter((u) => u.outputId === output.id);
    const community =
      output.kind === "komunita" ? communityCountAt(data.snapshots, output.id, asOf) : null;
    const runs: RunStatus[] = [];
    let akceCount = 0;

    if (needsManualCompletion(output)) {
      for (let run = 1; run <= output.runs; run++) {
        const runUnits = own.filter((u) => u.run === run).sort((a, b) => a.date.localeCompare(b.date));
        const doc = runDocs.get(seriesRunKey(output.id, run));
        const completed = doc && doc.completedDate <= asOf ? doc : undefined;
        runs.push({
          run,
          units: runUnits.length,
          firstDate: runUnits[0]?.date,
          lastDate: runUnits[runUnits.length - 1]?.date,
          completedDate: completed?.completedDate,
          note: completed?.note,
        });
        if (!completed) continue;
        akceCount++;
        const eventIds = runUnits.flatMap((u) => (u.event ? [u.event.id] : []));
        const items = runUnits.flatMap((u) => (u.item ? [u.item] : []));
        akce.push({
          key: seriesRunKey(output.id, run),
          output,
          run: output.runs > 1 ? run : undefined,
          title: output.runs > 1 ? `${output.label} – ${run}. běh` : output.label,
          date: completed.completedDate,
          firstDate: runUnits[0]?.date,
          lastDate: runUnits[runUnits.length - 1]?.date,
          units: runUnits.length,
          eventIds,
          itemIds: items.map((i) => i.id),
          persons:
            output.kind === "komunita"
              ? communityCountAt(data.snapshots, output.id, asOf)?.count ?? 0
              : uniquePersons(eventIds, byEvent),
          reach: items.reduce((s, i) => s + outputReachTotal(i), 0),
          ageGroup: combinedAgeGroup(
            runUnits.map((u) => u.event?.ageTargetGroup ?? u.item?.ageTargetGroup),
            output.defaultAgeTargetGroup
          ),
        });
      }
    } else {
      // Samostatné akce – každá akce se započítá k datu konání.
      for (const u of own) {
        // NaZemi: samostatný díl obsahového výstupu (unitsPerRun = 1) se
        // započítá k datu zveřejnění.
        if (u.item) {
          akceCount++;
          akce.push({
            key: `item:${u.item.id}`,
            output,
            title: u.item.title,
            date: u.date,
            firstDate: u.date,
            lastDate: u.date,
            units: 1,
            eventIds: [],
            itemIds: [u.item.id],
            persons: 0,
            reach: outputReachTotal(u.item),
            ageGroup: u.item.ageTargetGroup ?? output.defaultAgeTargetGroup,
          });
          continue;
        }
        if (!u.event) continue;
        akceCount++;
        akce.push({
          key: `event:${u.event.id}`,
          output,
          title: u.event.name,
          date: u.date,
          // U vícedenní akce je u.date datum konce – rozsah od prvního dne.
          firstDate: u.event.date,
          lastDate: u.date,
          units: 1,
          eventIds: [u.event.id],
          itemIds: [],
          persons: uniquePersons([u.event.id], byEvent),
          reach: 0,
          ageGroup: u.event.ageTargetGroup ?? output.defaultAgeTargetGroup,
        });
      }
    }

    outputs.push({
      output,
      units: own.length,
      unitsPlanned: output.runs * output.unitsPerRun,
      akce: akceCount,
      runs,
      community,
    });
  }

  akce.sort((a, b) => a.date.localeCompare(b.date));
  return { outputs, akce };
}

// ---------- indikátory za období ----------

export interface PersonRow {
  key: string;
  firstName: string;
  lastName: string;
  email: string;
  ageCategory: AgeCategory;
  ageUnverified?: boolean; // věk jen odhadnutý (účastník z reportu docházky)
  firstDate: string; // první účast v projektu
  firstOutputCode: string; // číslo výstupu ZPP, na kterém se účast dokládá
  outputIds: string[]; // výstupy ZPP, kterých se osoba účastnila
  eventIds: string[]; // všechny akce, kterých se osoba zúčastnila (k datu „do")
  eventNames: string[];
}

export interface PeriodIndicators {
  from: string | null;
  to: string;
  akceCumulative: OsvetovaAkce[];
  akceInPeriod: OsvetovaAkce[];
  personsCumulative: PersonRow[];
  personsInPeriod: PersonRow[];
  participationsCumulative: number; // všechny účasti (s opakováním) k datu „do"
  outputs: OutputPlneni[];
  community: { output: ZppOutputConfig; atTo: CommunitySnapshotDoc | null; beforeFrom: CommunitySnapshotDoc | null }[];
}

export function dayBefore(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function buildPersons(data: ReportingData, asOf: string): { persons: PersonRow[]; participations: number } {
  const eventById = new Map(data.events.map((e) => [e.id, e]));
  const byPerson = new Map<string, PersonRow>();
  let participations = 0;
  // Registrace seřazené podle data akce → první výskyt = první účast.
  const regs = data.registrations
    .filter((r) => r.status === "participant")
    .map((r) => {
      const e = eventById.get(r.eventId);
      return { r, e, date: e ? participationDate(e) : null };
    })
    .filter((x): x is { r: RegistrationDoc; e: EventDoc; date: string } => !!x.e && !!x.date && x.date <= asOf);

  // Členové komunity registrovaní formulářem (pokud se dle konfigurace
  // počítají do 525 105) – účast k datu registrace.
  type Participation = {
    date: string;
    sort: string;
    outputId: string;
    eventId?: string;
    name: string;
    person: Pick<RegistrationDoc, "firstName" | "lastName" | "email" | "ageCategory" | "ageUnverified">;
  };
  const items: Participation[] = regs.map(({ r, e, date }) => ({
    date,
    sort: `${date} ${e.startTime}`,
    outputId: e.eventType,
    eventId: e.id,
    name: e.name,
    person: r,
  }));
  for (const m of data.communityMembers ?? []) {
    const output = getOutput(m.outputId);
    if (!output?.communitySignup?.countIn525105) continue;
    const date = pragueDate(m.createdAt);
    if (date > asOf) continue;
    items.push({ date, sort: `${date} 99:99`, outputId: m.outputId, name: output.label, person: m });
  }
  items.sort((a, b) => a.sort.localeCompare(b.sort));

  for (const it of items) {
    participations++;
    const key = personKey(it.person);
    const existing = byPerson.get(key);
    if (existing) {
      // Věk z pozdější přihlášky má přednost před odhadem z reportu docházky.
      if (existing.ageUnverified && !it.person.ageUnverified) {
        existing.ageCategory = it.person.ageCategory;
        existing.ageUnverified = false;
      }
      if (!existing.outputIds.includes(it.outputId)) existing.outputIds.push(it.outputId);
      if (it.eventId ? !existing.eventIds.includes(it.eventId) : !existing.eventNames.includes(it.name)) {
        if (it.eventId) existing.eventIds.push(it.eventId);
        existing.eventNames.push(it.name);
      }
      continue;
    }
    const r = it.person;
    byPerson.set(key, {
      key,
      firstName: r.firstName,
      lastName: r.lastName,
      email: r.email,
      ageCategory: r.ageCategory,
      ageUnverified: r.ageUnverified === true,
      firstDate: it.date,
      firstOutputCode: getOutput(it.outputId)?.code ?? "",
      outputIds: [it.outputId],
      eventIds: it.eventId ? [it.eventId] : [],
      eventNames: [it.name],
    });
  }
  const persons = Array.from(byPerson.values()).sort(
    (a, b) => a.lastName.localeCompare(b.lastName, "cs") || a.firstName.localeCompare(b.firstName, "cs")
  );
  return { persons, participations };
}

export function buildPeriodIndicators(data: ReportingData, from: string | null, to: string): PeriodIndicators {
  const { outputs, akce } = buildPlneni(data, to);
  const { persons, participations } = buildPersons(data, to);
  const inPeriod = (d: string) => !from || d >= from;
  const before = from ? dayBefore(from) : null;

  return {
    from,
    to,
    akceCumulative: akce,
    akceInPeriod: akce.filter((a) => inPeriod(a.date)),
    personsCumulative: persons,
    personsInPeriod: persons.filter((p) => inPeriod(p.firstDate)),
    participationsCumulative: participations,
    outputs,
    community: OUTPUTS.filter((o) => o.kind === "komunita").map((output) => ({
      output,
      atTo: communityCountAt(data.snapshots, output.id, to),
      beforeFrom: before ? communityCountAt(data.snapshots, output.id, before) : null,
    })),
  };
}
