// Pozn.: záměrně bez "server-only" – čisté mapování/agregace bez tajných klíčů.
//
// Podklady pro vykazování Specifických datových položek (SDP) do ISKP21+
// (OPJAK_RgŠ27–RgŠ30). Pravidla (SPpŽP výzvy 02_24_038, kap. 7.8.5, a
// připomínky ŘO k 1. ZoR):
//  - SDP se vyplňují kumulativně (stav k datu „do").
//  - RgŠ27, RgŠ28 a RgŠ29 jsou vázané na indikátor 510 172 → počítají se
//    jen z osvětových akcí, které už jsou v 510 172 započítané (samostatné
//    akce a uzavřené série), jednotkou je 1 akce (ne díl). RgŠ27 navíc
//    „Cena" = odhadovaný počet osob, na které měly akce dopad (u akcí unikátní
//    účastníci, u online obsahu dosah dílů, u komunity počet členů). Série
//    vedená pod více tématy se započítá do každého z nich.
//  - RgŠ30 je vázaná na aktivitu → průběžně ze všech akcí a dílů k datu,
//    včetně neuzavřených sérií; ke každému číslu se uvádí zvolená metrika.
//    SPpŽP: "přibližný počet interakcí" – u akcí proto součet účastníků
//    jednotlivých akcí (osoba na dvou akcích = 2 interakce), ne unikátní
//    osoby. Unikátní osoby se počítají jen v indikátoru 525 105.
// Témata, typy a kanály jednotlivých výstupů jsou v src/config/projekt.ts.

import {
  AGE_TARGET_GROUP_LABELS,
  SDP_CHANNEL_LABELS,
  SDP_CHANNEL_OTHER_TEXT,
  SDP_EVENT_KIND_LABELS,
  SDP_EVENT_KIND_OTHER_TEXT,
  SDP_TOPIC_LABELS,
  SDP_TOPIC_OTHER_TEXT,
  type AgeTargetGroup,
  type EventDoc,
  type SdpChannel,
  type SdpEventKind,
  type SdpTopic,
} from "./types";
import { getOutput } from "./zpp";
import { OUTPUTS } from "./zpp";
import {
  buildPlneni,
  communityCountAt,
  outputReachTotal,
  participantsByEvent,
  type OsvetovaAkce,
  type ReportingData,
} from "./reporting";

// Kanál (RgŠ30) u akce: podle režimu (online/prezenčně) a typu.
export function eventChannel(event: Pick<EventDoc, "eventType" | "isOnline">): SdpChannel {
  if (!event.isOnline) return "osobni-komunikace";
  if (getOutput(event.eventType)?.sdpKind === "webinare") return "webinare-kanal";
  return "videokonference";
}

// ISKP zobrazuje/očekává čísla v poli "Číslo" s desetinnou čárkou a 2
// desetinnými místy (viz screenshoty ze ZoR, např. "2,00").
export function formatIskpNumber(n: number): string {
  return n.toFixed(2).replace(".", ",");
}

// ---------- report ----------

export interface SdpRow {
  code: string;
  name: string;
  count: number;
  text?: string;
}

export interface SdpTopicRow extends SdpRow {
  price: number; // pole „Cena/Sazba" – odhadovaný počet osob, na které měly akce dopad
}

export interface SdpAgeRow extends SdpRow {
  percent: number;
}

export interface SdpChannelRow extends SdpRow {
  reach: number; // počet interakcí – zapisuje se do pole „Číslo"
  metric: string; // popis zvolené metriky (ŘO ho chce u každé ZoR)
}

export interface SdpUnitRow {
  date: string;
  name: string;
  outputCode: string;
  channel: string;
  interactions: number;
  source: string;
}

export interface SdpReport {
  asOf: string;
  topics: SdpTopicRow[];
  kinds: SdpRow[];
  ageGroups: SdpAgeRow[];
  channels: SdpChannelRow[];
  akce: OsvetovaAkce[]; // podklad pro RgŠ27–29
  units: SdpUnitRow[]; // podklad pro RgŠ30
}

function akcePrice(a: OsvetovaAkce): number {
  return a.output.kind === "obsah" ? a.reach : a.persons;
}

const CONTENT_METRIC: Partial<Record<SdpChannel, string>> = {
  "web-informace": "Součet zobrazení stránek s publikovaným obsahem",
  youtube: "Součet zhlédnutí videí",
  "podcasty-platformy": "Součet poslechů všech dílů podcastu",
};

const EVENT_METRIC: Partial<Record<SdpChannel, string>> = {
  "osobni-komunikace":
    "Součet účastníků jednotlivých prezenčních akcí dle prezenčních listin",
  "webinare-kanal":
    "Součet osob, které se skutečně zúčastnily jednotlivých webinářů (dle reportu docházky)",
  videokonference:
    "Součet osob, které se skutečně zúčastnily jednotlivých online akcí (dle reportu docházky)",
};

export function buildSdpReport(data: ReportingData, asOf: string): SdpReport {
  const { akce } = buildPlneni(data, asOf);

  // RgŠ27–29 z osvětových akcí 510 172
  const topicStats = new Map<SdpTopic, { count: number; price: number }>();
  const kindCounts = new Map<SdpEventKind, number>();
  const ageCounts = new Map<AgeTargetGroup, number>();
  for (const a of akce) {
    for (const t of a.output.topics) {
      const s = topicStats.get(t) ?? { count: 0, price: 0 };
      s.count += 1;
      s.price += akcePrice(a);
      topicStats.set(t, s);
    }
    kindCounts.set(a.output.sdpKind, (kindCounts.get(a.output.sdpKind) ?? 0) + 1);
    ageCounts.set(a.ageGroup, (ageCounts.get(a.ageGroup) ?? 0) + 1);
  }

  const topics: SdpTopicRow[] = (Object.keys(SDP_TOPIC_LABELS) as SdpTopic[])
    .filter((t) => topicStats.get(t))
    .map((t) => ({
      code: "OPJAK_RgŠ27",
      name: SDP_TOPIC_LABELS[t],
      count: topicStats.get(t)!.count,
      price: topicStats.get(t)!.price,
      text: SDP_TOPIC_OTHER_TEXT[t],
    }));

  const kinds: SdpRow[] = (Object.keys(SDP_EVENT_KIND_LABELS) as SdpEventKind[])
    .filter((k) => kindCounts.get(k))
    .map((k) => ({
      code: "OPJAK_RgŠ28",
      name: SDP_EVENT_KIND_LABELS[k],
      count: kindCounts.get(k) ?? 0,
      text: SDP_EVENT_KIND_OTHER_TEXT[k],
    }));

  const ageGroups: SdpAgeRow[] = (Object.keys(AGE_TARGET_GROUP_LABELS) as AgeTargetGroup[]).map(
    (g) => {
      const count = ageCounts.get(g) ?? 0;
      return {
        code: "OPJAK_RgŠ29",
        name: AGE_TARGET_GROUP_LABELS[g],
        count,
        percent: akce.length > 0 ? Math.round((count / akce.length) * 10000) / 100 : 0,
      };
    }
  );

  // RgŠ30 průběžně ze všech akcí a dílů k datu
  const byEvent = participantsByEvent(data);
  const channelPersons = new Map<SdpChannel, { participations: number; count: number }>();
  const channelContent = new Map<SdpChannel, { reach: number; count: number; platforms: Set<string> }>();
  const units: SdpUnitRow[] = [];

  for (const e of data.events) {
    if (e.date > asOf) continue;
    const ch = eventChannel(e);
    const s = channelPersons.get(ch) ?? { participations: 0, count: 0 };
    s.count += 1;
    const regs = byEvent.get(e.id) ?? [];
    s.participations += regs.length;
    channelPersons.set(ch, s);
    units.push({
      date: e.date,
      name: e.name,
      outputCode: getOutput(e.eventType)?.code ?? "",
      channel: SDP_CHANNEL_LABELS[ch],
      interactions: regs.length,
      source: e.isOnline ? "Docházka / registrace v systému" : "Prezenční listina",
    });
  }

  for (const item of data.outputItems) {
    if (item.date > asOf) continue;
    const output = getOutput(item.seriesType);
    const ch = output?.channel;
    if (!ch) continue;
    const reach = outputReachTotal(item);
    const s = channelContent.get(ch) ?? { reach: 0, count: 0, platforms: new Set<string>() };
    s.count += 1;
    s.reach += reach;
    for (const r of item.reach ?? []) if (r.count > 0) s.platforms.add(r.platform);
    channelContent.set(ch, s);
    units.push({
      date: item.date,
      name: item.title,
      outputCode: output.code,
      channel: SDP_CHANNEL_LABELS[ch],
      interactions: reach,
      source:
        (item.reach ?? []).length > 0
          ? (item.reach ?? []).map((r) => `${r.platform}: ${r.count}`).join("; ")
          : "— zatím nezadáno —",
    });
  }

  // Komunita (Discord) – počet členů k datu jako počet interakcí.
  const channelCommunity = new Map<SdpChannel, { members: number; date: string }>();
  for (const o of OUTPUTS) {
    if (o.kind !== "komunita" || !o.channel) continue;
    const snap = communityCountAt(data.snapshots, o.id, asOf);
    if (!snap) continue;
    channelCommunity.set(o.channel, { members: snap.count, date: snap.date });
    units.push({
      date: snap.date,
      name: o.label,
      outputCode: o.code,
      channel: SDP_CHANNEL_LABELS[o.channel],
      interactions: snap.count,
      source: snap.note ? `Počet členů – ${snap.note}` : "Počet členů (zadáno ručně)",
    });
  }

  const channels: SdpChannelRow[] = [];
  for (const ch of Object.keys(SDP_CHANNEL_LABELS) as SdpChannel[]) {
    const p = channelPersons.get(ch);
    const c = channelContent.get(ch);
    const k = channelCommunity.get(ch);
    if (!p && !c && !k) continue;
    const parts: string[] = [];
    if (k) parts.push(`Počet členů komunity k ${k.date.split("-").reverse().join(". ")}`);
    if (p) parts.push(EVENT_METRIC[ch] ?? "Počet unikátních účastníků akcí");
    if (c) {
      const platforms = Array.from(c.platforms);
      parts.push(
        `${CONTENT_METRIC[ch] ?? "Součet interakcí"}${platforms.length ? ` (${platforms.join(", ")})` : ""}`
      );
    }
    channels.push({
      code: "OPJAK_RgŠ30",
      name: SDP_CHANNEL_LABELS[ch],
      count: (p?.count ?? 0) + (c?.count ?? 0) + (k ? 1 : 0),
      reach: (p?.participations ?? 0) + (c?.reach ?? 0) + (k?.members ?? 0),
      metric: parts.join("; ") + ".",
      text: SDP_CHANNEL_OTHER_TEXT[ch],
    });
  }

  units.sort((a, b) => a.date.localeCompare(b.date));
  return { asOf, topics, kinds, ageGroups, channels, akce, units };
}

// Spáruje aktuální a předchozí stav podle názvu číselníku a vrátí přírůstek.
export function deltaByName<T extends { name: string }>(
  current: T[],
  previous: T[] | null,
  value: (row: T) => number
): (T & { delta: number | null })[] {
  // Klíč název + text – "Jiné - upřesněte" se může v číselníku opakovat s jiným textem.
  const key = (r: T) => `${r.name}|${(r as { text?: string }).text ?? ""}`;
  const prev = new Map(previous?.map((r) => [key(r), value(r)]) ?? []);
  return current.map((r) => ({
    ...r,
    delta: previous ? Math.round((value(r) - (prev.get(key(r)) ?? 0)) * 100) / 100 : null,
  }));
}
