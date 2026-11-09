// Konfigurace projektu – výstupy dle Základních parametrů projektu (ZPP) a
// cílové hodnoty indikátorů. Toto je jediné místo, které se mění při nasazení
// AMOS pro jiný projekt nebo jiného zadavatele: názvy, čísla výstupů,
// četnosti (= příspěvek do indikátoru 510 172 Počet osvětových akcí), počty
// dílčích akcí/dílů v sérii, rozsah, forma a mapování na SDP.
//
// Zdroj pro tento projekt: soubory_grantu/16419_Zakladni_parametry_projektu.pdf
// (tabulky Výstupy podaktivity 4.1 a Výstupy aktivity 4) a podaná žádost
// (popis indikátoru 525 105). Pravidla počítání viz SPpŽP výzvy 02_24_038,
// kap. 7.8 (indikátory) a 7.8.5 (SDP):
//  - Samostatné akce, které na sebe nenavazují, se do 510 172 počítají každá
//    zvlášť (runs = počet akcí, unitsPerRun = 1).
//  - Série (více akcí stejného tématu i druhu, podcast, web, profil na soc.
//    síti) se počítá jako 1 akce bez ohledu na počet dílů (unitsPerRun > 1).
//    ŘO ji uzná až po jejím dokončení (připomínky k 1. ZoR), proto se série
//    v AMOS ručně „uzavírá" na stránce Plnění výstupů.
//  - Součet runs všech výstupů = cílová hodnota 510 172.
//
// Klíče `id` jsou uložené ve Firestore (EventDoc.eventType,
// OutputItemDoc.seriesType) – existující id neměňte, jen přidávejte nová.

import type { AgeTargetGroup, SdpChannel, SdpEventKind, SdpTopic } from "@/lib/types";

// akce = událost s přihláškami/účastníky (EventDoc)
// obsah = online výstup bez účastníků, eviduje se po dílech (OutputItemDoc)
// komunita = online komunita, eviduje se jen počet členů (CommunitySnapshotDoc)
export type ZppOutputKind = "akce" | "obsah" | "komunita";
export type ZppOutputForm = "online" | "prezencni" | "hybridni";

export interface ZppOutputConfig {
  id: string;
  code: string; // Číslo výstupu dle ZPP
  label: string; // Typ výstupu dle ZPP – jde i na prezenční listinu
  shortLabel: string; // krátký název typu akce/dílu pro veřejný web a přehledy
  kind: ZppOutputKind;
  form: ZppOutputForm;
  runs: number; // Četnost dle ZPP = příspěvek do 510 172
  unitsPerRun: number; // počet dílčích akcí/dílů v jednom běhu; 1 = samostatná akce
  unitLabel: string; // jak se jmenuje jedna dílčí akce/díl (v 1. pádě j. č.)
  scope: string; // Rozsah dle ZPP (text pro soupisku a přehledy)
  // Rozsah jedné dílčí akce/dílu v minutách – pro kontrolu před ZoR.
  // min = max → přesná délka; jen min → alespoň; vynechat → nekontroluje se.
  durationMinutes?: { min: number; max?: number };
  topics: readonly SdpTopic[]; // OPJAK_RgŠ27 – série přes víc témat se vykazuje pod všemi
  sdpKind: SdpEventKind; // OPJAK_RgŠ28
  channel?: SdpChannel; // OPJAK_RgŠ30 u obsahu (u akcí podle online/prezenčně)
  defaultAgeTargetGroup: AgeTargetGroup; // výchozí OPJAK_RgŠ29 u nové akce/dílu
  participantsTarget?: number; // rozpad cíle 525 105 dle žádosti (unikátní osoby)
  memberTarget?: number; // u komunity: plánovaný počet členů
  recordingUrl?: boolean; // u akce má smysl evidovat URL záznamu
  // Akce se do 510 172 nezapočítá k datu konání, ale až po ručním uzavření
  // (dlouhodobý kurz založený v AMOS jako jedna akce za celý běh).
  manualCompletion?: boolean;
}

export const ZPP_OUTPUTS = [
  // ---------- Téma 4.1.2 – regulatorní prostředí a legislativa ----------
  {
    id: "graficky-explainer",
    code: "4.1.2.1",
    label: "Série grafických explainerů",
    shortLabel: "Grafický explainer",
    kind: "obsah",
    form: "online",
    runs: 1,
    unitsPerRun: 10,
    unitLabel: "explainer",
    scope: "10 grafických explainerů (cca 2–5 normostran, infografiky, popisky, zdroje)",
    topics: ["regulatorni-prostredi"],
    sdpKind: "weby-webove-zalozky",
    channel: "web-informace",
    defaultAgeTargetGroup: "vsechny-kategorie",
  },
  {
    id: "video-explainer",
    code: "4.1.2.2",
    label: "Série video explainerů",
    shortLabel: "Video explainer",
    kind: "obsah",
    form: "online",
    runs: 1,
    unitsPerRun: 10,
    unitLabel: "video",
    scope: "10 video explainerů o délce cca 5–10 minut",
    durationMinutes: { min: 5, max: 10 },
    topics: ["regulatorni-prostredi"],
    // V žádosti je u RgŠ28 jen jedna varianta "Jiné - upřesněte" (použitá pro
    // hackathony), proto nejbližší zvolená varianta číselníku.
    sdpKind: "vzdelavaci-audiovizualni-projekce",
    channel: "youtube",
    defaultAgeTargetGroup: "vsechny-kategorie",
  },
  {
    id: "webinar-explaineru",
    code: "4.1.2.3",
    label: "Série webinářů k explainerům",
    shortLabel: "Webinář k explainerům",
    kind: "akce",
    form: "online",
    runs: 1,
    unitsPerRun: 10,
    unitLabel: "webinář",
    scope: "10 webinářů o délce 1,5 hodiny",
    durationMinutes: { min: 90 },
    topics: ["regulatorni-prostredi"],
    sdpKind: "webinare",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 100,
    recordingUrl: true,
  },
  {
    id: "discord",
    code: "4.1.2.4",
    label: "Discord komunita",
    shortLabel: "Discord komunita",
    kind: "komunita",
    form: "online",
    runs: 1,
    unitsPerRun: 1,
    unitLabel: "server",
    scope: "1 discord server, členění do mnoha tematických kanálů",
    topics: ["regulatorni-prostredi"],
    // SPpŽP: profil na soc. síti = 1 osvětová akce; varianta zvolená v žádosti.
    sdpKind: "profily-socialni-site",
    channel: "jine-discord",
    defaultAgeTargetGroup: "mladez",
    participantsTarget: 200,
    memberTarget: 200,
  },
  {
    id: "workshop-mapovani-akteru",
    code: "4.1.2.5",
    label: "Workshopy mapování stakeholderů",
    shortLabel: "Workshop mapování aktérů",
    kind: "akce",
    form: "prezencni",
    runs: 6,
    unitsPerRun: 1,
    unitLabel: "workshop",
    scope: "4 hodiny",
    durationMinutes: { min: 240 },
    topics: ["regulatorni-prostredi"],
    sdpKind: "workshopy",
    // Jediná zdokumentovaná výjimka z "všech kategorií" – cíleno na produktivní věk.
    defaultAgeTargetGroup: "produktivni-vek",
    participantsTarget: 72,
  },
  {
    id: "hackathon",
    code: "4.1.2.6",
    label: "Hackathony",
    shortLabel: "Hackathon",
    kind: "akce",
    form: "prezencni",
    runs: 4,
    unitsPerRun: 1,
    unitLabel: "hackathon",
    scope: "4 hodiny",
    durationMinutes: { min: 240 },
    topics: ["regulatorni-prostredi"],
    sdpKind: "jine-hackathony",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 40,
  },

  // ---------- Téma 4.1.3 – dekarbonizace a spravedlivá transformace ----------
  {
    id: "webova-platforma",
    code: "4.1.3.1",
    label: "Webová platforma Dekarbonizujeme Česko",
    shortLabel: "Webová záložka",
    kind: "obsah",
    form: "online",
    runs: 1,
    unitsPerRun: 50,
    unitLabel: "záložka",
    scope: "Min. 50 webových záložek tříděných do 8 sekcí",
    topics: ["dekarbonizace"],
    sdpKind: "weby-webove-zalozky",
    channel: "web-informace",
    defaultAgeTargetGroup: "vsechny-kategorie",
  },
  {
    id: "webinar-dekarbonizace",
    code: "4.1.3.2",
    label: "Série webinářů k dekarbonizaci a spravedlivé transformaci",
    shortLabel: "Webinář k dekarbonizaci",
    kind: "akce",
    form: "online",
    runs: 2,
    unitsPerRun: 6,
    unitLabel: "webinář",
    scope: "6 webinářů o délce 2 hodiny",
    durationMinutes: { min: 120 },
    topics: ["dekarbonizace"],
    sdpKind: "webinare",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 120,
    recordingUrl: true,
  },
  {
    id: "workshop-scenarioveho-planovani",
    code: "4.1.3.3",
    label: "Workshopy scénářového plánování",
    shortLabel: "Workshop scénářového plánování",
    kind: "akce",
    form: "prezencni",
    runs: 5,
    unitsPerRun: 1,
    unitLabel: "workshop",
    scope: "6 hodin",
    durationMinutes: { min: 360 },
    topics: ["dekarbonizace"],
    sdpKind: "workshopy",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 60,
  },
  {
    id: "world-cafe-workshop",
    code: "4.1.3.4",
    label: "World café sessions",
    shortLabel: "World café workshop",
    kind: "akce",
    // ZPP uvádí online, realizuje se prezenčně – změna v ISKP podána/podává se.
    form: "prezencni",
    runs: 5,
    unitsPerRun: 1,
    unitLabel: "setkání",
    scope: "3 hodiny",
    durationMinutes: { min: 180 },
    topics: ["dekarbonizace"],
    sdpKind: "workshopy",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 125,
  },

  // ---------- Výstupy aktivity 4 (napříč tématy) ----------
  {
    id: "podcast",
    code: "4.1.0.1",
    label: "Podcastová série",
    shortLabel: "Díl podcastu",
    kind: "obsah",
    form: "online",
    runs: 1,
    unitsPerRun: 25,
    unitLabel: "díl",
    scope: "25 dílů podcastu, každý 30–60 minut",
    durationMinutes: { min: 30, max: 60 },
    topics: ["regulatorni-prostredi", "dekarbonizace"],
    sdpKind: "podcasty",
    channel: "podcasty-platformy",
    defaultAgeTargetGroup: "vsechny-kategorie",
  },
  {
    id: "zive-nahravani-podcastu",
    code: "4.1.0.2",
    label: "Podcastová série naživo",
    shortLabel: "Živé nahrávání podcastu",
    kind: "akce",
    form: "prezencni",
    runs: 1,
    unitsPerRun: 5,
    unitLabel: "živé nahrávání",
    scope: "5 dílů podcastu s živým nahráváním, každý 45–90 minut",
    durationMinutes: { min: 45, max: 90 },
    topics: ["regulatorni-prostredi", "dekarbonizace"],
    sdpKind: "podcasty",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 100,
    recordingUrl: true,
  },
  {
    id: "kratkodoby-kurz",
    code: "4.1.0.3",
    label: "Kurz ochrany klimatu",
    shortLabel: "Kurz ochrany klimatu",
    kind: "akce",
    form: "prezencni",
    runs: 2,
    // Celý dvoudenní kurz = jedna akce v AMOS = 1 akce v 510 172.
    unitsPerRun: 1,
    unitLabel: "kurz",
    scope: "dvoudenní kurz (14 hodin vzdělávání)",
    topics: ["prakticke-kompetence", "dekarbonizace"],
    sdpKind: "vzdelavaci-programy-pro-dospele",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 40,
  },
  {
    id: "dlouhodoby-kurz",
    code: "4.1.0.4",
    label: "Akademie ochrany klimatu",
    shortLabel: "Akademie ochrany klimatu",
    kind: "akce",
    form: "prezencni",
    runs: 2,
    // Celý běh Akademie (10 setkání) = jedna akce v AMOS (přihlašuje se na celý
    // kurz). Do 510 172 se započítá až po uzavření běhu na stránce Plnění.
    unitsPerRun: 1,
    manualCompletion: true,
    unitLabel: "běh kurzu",
    scope: "dlouhodobý kurz o 10 setkáních (130 hodin vzdělávání)",
    topics: ["prakticke-kompetence", "regulatorni-prostredi", "dekarbonizace"],
    sdpKind: "vzdelavaci-programy-pro-dospele",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 40,
  },
] as const satisfies readonly ZppOutputConfig[];

// Cílové hodnoty indikátorů dle ZPP.
export const INDICATOR_TARGETS = {
  akce510172: 33, // Počet osvětových akcí – musí sedět se součtem runs výše
  osoby525105: 897, // Počet osob ovlivněných intervencí CŽU (vč. 200 z Discordu)
} as const;

// RSS feed podcastu – z něj se načítá délka dílu (itunes:duration).
export const PODCAST_RSS_URL = "https://anchor.fm/s/1039e0eb8/podcast/rss";
