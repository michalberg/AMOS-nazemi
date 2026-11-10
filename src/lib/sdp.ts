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
  SDP_EVENT_KIND_LABELS,
  SDP_TOPIC_LABELS,
  type AgeTargetGroup,
  type EventDoc,
  type SdpChannel,
  type SdpEventKind,
  type SdpTopic,
} from "./types";
import { eventCountDate, getOutput } from "./zpp";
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
    "Součet osob, které se skutečně zúčastnily jednotlivých webinářů (dle reportu docházky, například ze Zoomu)",
  videokonference:
    "Součet osob, které se skutečně zúčastnily jednotlivých online akcí (dle reportu docházky, například ze Zoomu)",
};

// Řádky SDP se seskupují podle varianty číselníku a textu – varianta
// „Jiné - upřesněte“ může mít u různých výstupů různý text.
type Keyed<V extends string> = { variant: V; text?: string };
const keyOf = <V extends string>(k: Keyed<V>) => `${k.variant}|${k.text ?? ""}`;

function orderedKeys<V extends string, S>(map: Map<string, S & Keyed<V>>, labels: Record<V, string>): (S & Keyed<V>)[] {
  const order = Object.keys(labels);
  return Array.from(map.values()).sort(
    (a, b) => order.indexOf(a.variant) - order.indexOf(b.variant) || (a.text ?? "").localeCompare(b.text ?? "", "cs")
  );
}

export function buildSdpReport(data: ReportingData, asOf: string): SdpReport {
  const { akce } = buildPlneni(data, asOf);

  // RgŠ27–29 z osvětových akcí 510 172
  const topicStats = new Map<string, Keyed<SdpTopic> & { count: number; price: number }>();
  const kindStats = new Map<string, Keyed<SdpEventKind> & { count: number }>();
  const ageCounts = new Map<AgeTargetGroup, number>();
  for (const a of akce) {
    for (const t of a.output.topics) {
      const key: Keyed<SdpTopic> = { variant: t, text: t === "jine" ? a.output.topicOther : undefined };
      const s = topicStats.get(keyOf(key)) ?? { ...key, count: 0, price: 0 };
      s.count += 1;
      s.price += akcePrice(a);
      topicStats.set(keyOf(key), s);
    }
    const kk: Keyed<SdpEventKind> = {
      variant: a.output.sdpKind,
      text: a.output.sdpKind === "jine" ? a.output.sdpKindOther : undefined,
    };
    const ks = kindStats.get(keyOf(kk)) ?? { ...kk, count: 0 };
    ks.count += 1;
    kindStats.set(keyOf(kk), ks);
    ageCounts.set(a.ageGroup, (ageCounts.get(a.ageGroup) ?? 0) + 1);
  }

  const topics: SdpTopicRow[] = orderedKeys(topicStats, SDP_TOPIC_LABELS).map((t) => ({
    code: "OPJAK_RgŠ27",
    name: SDP_TOPIC_LABELS[t.variant],
    count: t.count,
    price: t.price,
    text: t.text,
  }));

  const kinds: SdpRow[] = orderedKeys(kindStats, SDP_EVENT_KIND_LABELS).map((k) => ({
    code: "OPJAK_RgŠ28",
    name: SDP_EVENT_KIND_LABELS[k.variant],
    count: k.count,
    text: k.text,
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
  type ChannelStat = Keyed<SdpChannel> & {
    events: number;
    participations: number;
    items: number;
    reach: number;
    platforms: Set<string>;
    community?: { members: number; date: string };
  };
  const channelStats = new Map<string, ChannelStat>();
  const stat = (variant: SdpChannel, text?: string): ChannelStat => {
    const key = keyOf({ variant, text });
    let s = channelStats.get(key);
    if (!s) {
      s = { variant, text, events: 0, participations: 0, items: 0, reach: 0, platforms: new Set() };
      channelStats.set(key, s);
    }
    return s;
  };
  const units: SdpUnitRow[] = [];

  for (const e of data.events) {
    // Stejné datum jako u 510 172 a 525 105 (vícedenní akce k datu konce).
    const countDate = eventCountDate(e);
    if (!countDate || countDate > asOf) continue;
    const ch = eventChannel(e);
    const s = stat(ch);
    s.events += 1;
    const regs = byEvent.get(e.id) ?? [];
    s.participations += regs.length;
    units.push({
      date: countDate,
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
    const s = stat(ch, ch === "jine" ? output.channelOther : undefined);
    s.items += 1;
    s.reach += reach;
    for (const r of item.reach ?? []) if (r.count > 0) s.platforms.add(r.platform);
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

  // Komunita – počet členů k datu jako počet interakcí.
  for (const o of OUTPUTS) {
    if (o.kind !== "komunita" || !o.channel) continue;
    const snap = communityCountAt(data.snapshots, o.id, asOf);
    if (!snap) continue;
    stat(o.channel, o.channel === "jine" ? o.channelOther : undefined).community = {
      members: snap.count,
      date: snap.date,
    };
    units.push({
      date: snap.date,
      name: o.label,
      outputCode: o.code,
      channel: SDP_CHANNEL_LABELS[o.channel],
      interactions: snap.count,
      source: snap.note ? `Počet členů – ${snap.note}` : "Počet členů (zadáno ručně)",
    });
  }

  const channels: SdpChannelRow[] = orderedKeys(channelStats, SDP_CHANNEL_LABELS).map((s) => {
    const parts: string[] = [];
    if (s.community) {
      parts.push(`Počet členů komunity k ${s.community.date.split("-").reverse().join(". ")}`);
    }
    if (s.events) parts.push(EVENT_METRIC[s.variant] ?? "Součet účastníků jednotlivých akcí");
    if (s.items) {
      const platforms = Array.from(s.platforms);
      parts.push(
        `${CONTENT_METRIC[s.variant] ?? "Součet interakcí"}${platforms.length ? ` (${platforms.join(", ")})` : ""}`
      );
    }
    return {
      code: "OPJAK_RgŠ30",
      name: SDP_CHANNEL_LABELS[s.variant],
      count: s.events + s.items + (s.community ? 1 : 0),
      reach: s.participations + s.reach + (s.community?.members ?? 0),
      metric: parts.join("; ") + ".",
      text: s.text,
    };
  });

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
