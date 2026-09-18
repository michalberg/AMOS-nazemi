// Pozn.: záměrně bez "server-only" – čisté typy/mapování/agregace bez tajných
// klíčů, potřeba i v klientských komponentách formulářů (výchozí hodnoty polí).
import type { AgeTargetGroup, EventDoc, EventType, OutputItemDoc, OutputSeriesType } from "./types";
import {
  AGE_TARGET_GROUP_LABELS,
  SDP_CHANNEL_LABELS,
  SDP_EVENT_KIND_LABELS,
  SDP_EVENT_KIND_OTHER_TEXT,
  SDP_TOPIC_LABELS,
  SDP_TOPIC_OTHER_TEXT,
  type SdpChannel,
  type SdpEventKind,
  type SdpTopic,
} from "./types";

// Podklady pro vykazování Specifických datových položek (SDP) do ISKP21+
// za projekt OP JAK (RgŠ27–RgŠ30). Číselníkové hodnoty a texty u "Jiné"
// odpovídají skutečnému číselníku ISKP a hodnotám použitým v podané žádosti
// (viz soubory_grantu/PODANY_PROJEKT.pdf a screenshoty ze ZoR). Samotné
// typy a číselníkové popisky jsou v lib/types.ts (potřeba i v klientských
// komponentách formulářů), zde jen mapovací tabulky a agregace pro report.
//
// Mapování eventType/seriesType → téma (RgŠ27) je odvozeno ze závazné přílohy
// žádosti (soubory_grantu/Podrobny_popis_realizace_aktivit_projektu.docx,
// tabulky "Výstupy 4.1" a "Výstupy 4"), která u každého výstupu/akce (dle
// jejich Čísla výstupu, např. 4.1.2.5) přesně určuje, pod které z podaktivit
// 4.1.2 / 4.1.3 / 4.1.5 spadá – projekt realizuje jen tato 3 témata, ostatní
// hodnoty číselníku RgŠ27 se u tohoto projektu nepoužívají. Typ akce (RgŠ28)
// není v příloze dán číselníkovou hodnotou (jen volným popisem "druhu
// výstupu"), takže jeho mapování je odborný odhad podle obsahu – u hackathonu
// a živého nahrávání podcastu potvrzený reálně použitou hodnotou v ISKP
// (screenshoty ze ZoR), ostatní doporučujeme před prvním vykázáním zkontrolovat.

// ---------- Mapování eventType → RgŠ27 / RgŠ28 ----------
// RgŠ27 dle tabulky "Výstupy 4.1"/"Výstupy 4" v Podrobném popisu realizace
// aktivit (Číslo výstupu → Téma): 4.1.2.3 Webináře k explainerům, 4.1.2.5
// Workshopy mapování stakeholderů a 4.1.2.6 Hackathony spadají pod téma 4.1.2
// (Regulatorní prostředí, legislativa); 4.1.3.2 Webináře k dekarbonizaci,
// 4.1.3.3 Scénářové plánování a 4.1.3.4 World café pod téma 4.1.3
// (Dekarbonizace a spravedlivá transformace); Kurz/Akademie ochrany klimatu
// (4.1.0.3/4.1.0.4) jsou vedeny pod více tématy (4.1.5, 4.1.2, 4.1.3), dle textu
// popisu ale těžištěm výuky je téma 4.1.5 (Praktické kompetence). Živé
// nahrávání podcastu (4.1.0.2) je vedeno pod tématy 4.1.2 i 4.1.3 zároveň –
// ve skutečně podaném vykázání SDP (viz screenshoty ze ZoR) proto použita
// varianta "Jiné - upřesněte".
export const EVENT_TYPE_TOPIC: Record<EventType, SdpTopic> = {
  "webinar-explaineru": "regulatorni-prostredi",
  "webinar-dekarbonizace": "dekarbonizace",
  "workshop-scenarioveho-planovani": "dekarbonizace",
  "workshop-mapovani-akteru": "regulatorni-prostredi",
  hackathon: "regulatorni-prostredi",
  "world-cafe-workshop": "dekarbonizace",
  "zive-nahravani-podcastu": "jine-komunikace-o-zmene",
  "kratkodoby-kurz": "prakticke-kompetence",
  "dlouhodoby-kurz": "prakticke-kompetence",
};

export const EVENT_TYPE_KIND: Record<EventType, SdpEventKind> = {
  "webinar-explaineru": "webinare",
  "webinar-dekarbonizace": "webinare",
  "workshop-scenarioveho-planovani": "workshopy",
  "workshop-mapovani-akteru": "workshopy",
  hackathon: "jine-hackathony",
  "world-cafe-workshop": "workshopy",
  "zive-nahravani-podcastu": "podcasty",
  "kratkodoby-kurz": "vzdelavaci-programy-pro-dospele",
  "dlouhodoby-kurz": "vzdelavaci-programy-pro-dospele",
};

// Kanál (RgŠ30) u živé akce: podle režimu (online/prezenčně) a typu.
export function eventChannel(event: Pick<EventDoc, "eventType" | "isOnline">): SdpChannel {
  if (!event.isOnline) return "osobni-komunikace";
  if (event.eventType === "webinar-explaineru" || event.eventType === "webinar-dekarbonizace") {
    return "webinare-kanal";
  }
  return "videokonference";
}

// ---------- Mapování seriesType (výstupy) → RgŠ27 / RgŠ28 / RgŠ30 ----------

// Série grafických/video explainerů (4.1.2.1/4.1.2.2) spadají čistě pod téma
// 4.1.2. Podcastová série (4.1.0.1) je dle tabulky Výstupy 4 vedena pod tématy
// 4.1.2 i 4.1.3 zároveň (jednotlivé díly se obsahově liší) – proto má výstup
// typu podcast na rozdíl od ostatních u sebe editovatelné pole s tématem
// (viz OutputItemDoc.topic), zde je jen výchozí hodnota pro nový díl.
export const OUTPUT_SERIES_TOPIC: Record<OutputSeriesType, SdpTopic> = {
  "graficky-explainer": "regulatorni-prostredi",
  "video-explainer": "regulatorni-prostredi",
  podcast: "dekarbonizace",
};

export const OUTPUT_SERIES_KIND: Record<OutputSeriesType, SdpEventKind> = {
  "graficky-explainer": "weby-webove-zalozky",
  // "Vzdělávací audiovizuální projekce" evokuje promítání na akci, ne
  // publikovanou video sérii na YouTube – proto "Jiné - upřesněte".
  "video-explainer": "jine-video-explainery",
  podcast: "podcasty",
};

export const OUTPUT_SERIES_CHANNEL: Record<OutputSeriesType, SdpChannel> = {
  "graficky-explainer": "web-informace",
  "video-explainer": "youtube",
  podcast: "podcasty-platformy",
};

// ---------- Agregovaný report ----------

export interface SdpRow {
  code: string;
  name: string;
  count: number;
  text?: string;
}

export interface SdpAgeRow extends SdpRow {
  percent: number;
}

export interface SdpChannelRow extends SdpRow {
  reach: number;
}

export interface SdpReport {
  topics: SdpRow[];
  kinds: SdpRow[];
  ageGroups: SdpAgeRow[];
  channels: SdpChannelRow[];
  totalActivities: number;
  missingAgeGroup: number;
}

function outputReachTotal(item: OutputItemDoc): number {
  return (item.reach ?? []).reduce((sum, r) => sum + (r.count || 0), 0);
}

// ISKP zobrazuje/očekává čísla v poli "Číslo" s desetinnou čárkou a 2
// desetinnými místy (viz screenshoty ze ZoR, např. "2,00").
export function formatIskpNumber(n: number): string {
  return n.toFixed(2).replace(".", ",");
}

// Téma výstupu: pokud má vlastní hodnotu (typicky u podcastu, kde se díl od
// dílu liší), použije se ta, jinak výchozí dle typu výstupu.
export function outputTopic(item: Pick<OutputItemDoc, "seriesType" | "topic">): SdpTopic {
  if (item.topic && item.topic in SDP_TOPIC_LABELS) return item.topic as SdpTopic;
  return OUTPUT_SERIES_TOPIC[item.seriesType];
}


export function buildSdpReport(events: EventDoc[], outputs: OutputItemDoc[]): SdpReport {
  const topicCounts = new Map<SdpTopic, number>();
  const kindCounts = new Map<SdpEventKind, number>();
  const ageCounts = new Map<AgeTargetGroup, number>();
  const channelStats = new Map<SdpChannel, { count: number; reach: number }>();
  let missingAgeGroup = 0;

  const bump = <K,>(map: Map<K, number>, key: K) => map.set(key, (map.get(key) ?? 0) + 1);
  const bumpChannel = (channel: SdpChannel, reach: number) => {
    const s = channelStats.get(channel) ?? { count: 0, reach: 0 };
    s.count += 1;
    s.reach += reach;
    channelStats.set(channel, s);
  };

  for (const e of events) {
    bump(topicCounts, EVENT_TYPE_TOPIC[e.eventType]);
    bump(kindCounts, EVENT_TYPE_KIND[e.eventType]);
    if (e.ageTargetGroup) bump(ageCounts, e.ageTargetGroup);
    else missingAgeGroup++;
    bumpChannel(eventChannel(e), e.participantCount ?? 0);
  }

  for (const o of outputs) {
    bump(topicCounts, outputTopic(o));
    bump(kindCounts, OUTPUT_SERIES_KIND[o.seriesType]);
    if (o.ageTargetGroup) bump(ageCounts, o.ageTargetGroup);
    else missingAgeGroup++;
    bumpChannel(OUTPUT_SERIES_CHANNEL[o.seriesType], outputReachTotal(o));
  }

  const totalActivities = events.length + outputs.length;

  const topics: SdpRow[] = (Object.keys(SDP_TOPIC_LABELS) as SdpTopic[])
    .filter((t) => topicCounts.get(t))
    .map((t) => ({
      code: "OPJAK_RgŠ27",
      name: SDP_TOPIC_LABELS[t],
      count: topicCounts.get(t) ?? 0,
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
        percent: totalActivities > 0 ? Math.round((count / totalActivities) * 10000) / 100 : 0,
      };
    }
  );

  const channels: SdpChannelRow[] = (Object.keys(SDP_CHANNEL_LABELS) as SdpChannel[])
    .filter((c) => channelStats.get(c))
    .map((c) => ({
      code: "OPJAK_RgŠ30",
      name: SDP_CHANNEL_LABELS[c],
      count: channelStats.get(c)?.count ?? 0,
      reach: channelStats.get(c)?.reach ?? 0,
    }));

  return { topics, kinds, ageGroups, channels, totalActivities, missingAgeGroup };
}

// Filtr pro kumulativní vykazování „k datu" – SDP se dle Pravidel pro žadatele
// a příjemce vykazují kumulativně za celou dobu realizace projektu, ne jen za
// aktuální období. Report „k datu X" = spočítat ze všech akcí/výstupů s datem
// konání/publikace do X včetně.
export function filterByAsOfDate<T extends { date: string }>(items: T[], asOfDate: string): T[] {
  return items.filter((item) => item.date <= asOfDate);
}

// Přírůstek za sledované období = report ke konci období minus report ke stavu
// těsně před jeho začátkem (tj. akce/výstupy s datem ostře před začátkem
// období se do "stavu před" počítají, ty od začátku dál už ne).
export function filterBeforeDate<T extends { date: string }>(items: T[], date: string): T[] {
  return items.filter((item) => item.date < date);
}

// Podkladový (auditovatelný) řádek pro jednu akci/výstup – doklad k tomu, jak
// vznikly součty v buildSdpReport. "source" ukazuje, odkud pochází číslo
// interakcí: u prezenčních (živých) akcí prezenční listina, u webinářů
// registrace v systému, u výstupů rozpis jednotlivých platforem (Google
// Analytics, Spotify for Creators, YouTube, Apple Podcasts…) zadaných v poli
// "Dosah / interakce po platformách".
export interface SdpItemRow {
  date: string;
  name: string;
  topic: string;
  eventKind: string;
  ageGroup: string;
  channel: string;
  interactions: number;
  source: string;
}

export function buildSdpItemRows(events: EventDoc[], outputs: OutputItemDoc[]): SdpItemRow[] {
  const rows: SdpItemRow[] = [];

  for (const e of events) {
    rows.push({
      date: e.date,
      name: e.name,
      topic: SDP_TOPIC_LABELS[EVENT_TYPE_TOPIC[e.eventType]],
      eventKind: SDP_EVENT_KIND_LABELS[EVENT_TYPE_KIND[e.eventType]],
      ageGroup: e.ageTargetGroup ? AGE_TARGET_GROUP_LABELS[e.ageTargetGroup] : "— chybí —",
      channel: SDP_CHANNEL_LABELS[eventChannel(e)],
      interactions: e.participantCount ?? 0,
      source: e.isOnline ? "Registrace v systému" : "Prezenční listina",
    });
  }

  for (const o of outputs) {
    const reach = o.reach ?? [];
    rows.push({
      date: o.date,
      name: o.title,
      topic: SDP_TOPIC_LABELS[outputTopic(o)],
      eventKind: SDP_EVENT_KIND_LABELS[OUTPUT_SERIES_KIND[o.seriesType]],
      ageGroup: o.ageTargetGroup ? AGE_TARGET_GROUP_LABELS[o.ageTargetGroup] : "— chybí —",
      channel: SDP_CHANNEL_LABELS[OUTPUT_SERIES_CHANNEL[o.seriesType]],
      interactions: outputReachTotal(o),
      source:
        reach.length > 0
          ? reach.map((r) => `${r.platform}: ${r.count}`).join("; ")
          : "— zatím nezadáno —",
    });
  }

  return rows.sort((a, b) => a.date.localeCompare(b.date));
}
