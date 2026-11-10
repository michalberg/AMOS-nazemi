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

// ---------- Projekt ----------

export const PROJECT = {
  name: "Dekarbonizujeme Česko: od kvalitních informací ke kvalitní diskusi",
  regNumber: "CZ.02.02.05/00/24_038/0016419",
  // Stránka projektu na webu příjemce (povinná publicita).
  infoUrl: "https://faktaoklimatu.cz/opjak",
  // Povinná publicita – obrázek s logy EU a MŠMT a text o spolufinancování.
  publicityImageUrl: "https://faktaoklimatu.cz/assets-local/opjak/eu-msmt-publicita.jpg",
  publicityText: "Tento projekt je spolufinancován Evropskou unií.",
} as const;

// ---------- Výstupy projektu dle ZPP ----------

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
  themes: readonly string[]; // téma podaktivity dle ZPP (např. "4.1.2") – první = hlavní pro Soupisku 510 172
  methods: string; // Metody dle ZPP – sloupec Metody v Soupisce 510 172
  scope: string; // Rozsah dle ZPP (text pro soupisku a přehledy)
  // Rozsah jedné dílčí akce/dílu v minutách – pro kontrolu před ZoR.
  // min = max → přesná délka; jen min → alespoň; vynechat → nekontroluje se.
  durationMinutes?: { min: number; max?: number };
  topics: readonly SdpTopic[]; // OPJAK_RgŠ27 – série přes víc témat se vykazuje pod všemi
  topicOther?: string; // text k tématu "jine" (RgŠ27)
  sdpKind: SdpEventKind; // OPJAK_RgŠ28
  sdpKindOther?: string; // text k typu "jine" (RgŠ28)
  channel?: SdpChannel; // OPJAK_RgŠ30 u obsahu a komunity (u akcí podle online/prezenčně)
  channelOther?: string; // text ke kanálu "jine" (RgŠ30)
  // Formulář dílu obsahového výstupu: nápověda k URL, zdroje dosahu
  // předvyplněné u nového dílu a způsob načtení metadat z URL.
  urlHint?: string;
  reachPlatforms?: readonly string[];
  metadata?: { parser: "fakta-explainer" } | { parser: "2050-podcast"; rssUrl: string };
  // Jen u komunity: veřejný registrační formulář na /klimadiscord. Specifické
  // pro tento projekt (Discord komunita) – jiné organizace ho nemají a pole
  // vynechají; bez něj stránka /klimadiscord neexistuje (404).
  communitySignup?: {
    title: string; // název komunity na stránce formuláře
    intro: string; // úvodní text formuláře
    inviteUrl: string | null; // pozvánka na Discord server – po odeslání se na ni přesměruje
    countIn525105: boolean; // registrovaní členové se počítají do indikátoru osob
  };
  defaultAgeTargetGroup: AgeTargetGroup; // výchozí OPJAK_RgŠ29 u nové akce/dílu
  participantsTarget?: number; // rozpad cíle 525 105 dle žádosti (unikátní osoby)
  memberTarget?: number; // u komunity: plánovaný počet členů
  recordingUrl?: boolean; // u akce má smysl evidovat URL záznamu
  // Vícedenní akce (kurz, Akademie) – u akce se zadává i datum konce a do
  // 510 172 se akce započítá až k tomuto datu (po skončení).
  multiDay?: boolean;
}

export const ZPP_OUTPUTS = [
  // ---------- Téma 4.1.2 – regulatorní prostředí a legislativa ----------
  {
    id: "graficky-explainer",
    code: "4.1.2.1",
    themes: ["4.1.2"],
    methods: "Storytelling, vizualizace, infografiky, sensemaking, fact-checking, rozklad problému na části, tvorba informační hierarchie",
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
    urlHint: "Web: https://faktaoklimatu.cz/explainery/…",
    reachPlatforms: ["Google Analytics"],
    metadata: { parser: "fakta-explainer" },
    defaultAgeTargetGroup: "vsechny-kategorie",
  },
  {
    id: "video-explainer",
    code: "4.1.2.2",
    themes: ["4.1.2"],
    methods: "Storytelling, vizuální komunikace, animace, natáčení, střih, sensemaking",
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
    urlHint: "YouTube: https://www.youtube.com/watch?v=…",
    reachPlatforms: ["YouTube"],
    defaultAgeTargetGroup: "vsechny-kategorie",
  },
  {
    id: "webinar-explaineru",
    code: "4.1.2.3",
    themes: ["4.1.2"],
    methods: "Prezentace, diskusní metody, Q&A s experty a tvůrci obsahu, evokační a reflexní aktivity, propojování s online komunitou",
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
    themes: ["4.1.2"],
    methods: "Peer-to-peer učení, moderované diskuse, AMA sessions s experty, ankety o klimatických politikách, tvorba komunity",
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
    channel: "jine",
    channelOther: "Discord komunita",
    communitySignup: {
      title: "Klimadiscord",
      intro:
        "Online komunita pro diskusi o klimatické a energetické politice. Před vstupem na Discord server prosíme o krátkou registraci – údaje potřebujeme pro vykazování projektu, který komunitu financuje.",
      // TODO: doplnit pozvánku na Discord server (https://discord.gg/…)
      inviteUrl: null,
      countIn525105: true,
    },
    defaultAgeTargetGroup: "mladez",
    participantsTarget: 200,
    memberTarget: 200,
  },
  {
    id: "workshop-mapovani-akteru",
    code: "4.1.2.5",
    themes: ["4.1.2"],
    methods: "Interaktivní mapování, skupinové diskuse, síťová analýza, networking, expertní mentoring",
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
    themes: ["4.1.2"],
    methods: "Projektové učení, týmová spolupráce, mentoring, prezentační metody, networking, práce s otevřenými daty",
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
    sdpKind: "jine",
    sdpKindOther: "Hackathony",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 40,
  },

  // ---------- Téma 4.1.3 – dekarbonizace a spravedlivá transformace ----------
  {
    id: "webova-platforma",
    code: "4.1.3.1",
    themes: ["4.1.3"],
    methods: "Vizualizace, infografiky, datové mapy, storytelling a sensemaking, case studies z českého prostředí, rozvíjející texty, propojování s dalšími aktivitami, interaktivní prvky",
    label: "Webová platforma Dekarbonizujeme Česko",
    shortLabel: "Webová platforma",
    kind: "obsah",
    form: "online",
    runs: 1,
    // Celá platforma = 1 osvětová akce (SPpŽP: jeden web = jedna akce bez
    // ohledu na počet záložek). Eviduje se jako jeden výstup (URL platformy).
    unitsPerRun: 1,
    unitLabel: "platforma",
    scope: "Min. 50 webových záložek tříděných do 8 sekcí",
    topics: ["dekarbonizace"],
    sdpKind: "weby-webove-zalozky",
    channel: "web-informace",
    urlHint: "Web platformy: https://…",
    reachPlatforms: ["Google Analytics"],
    defaultAgeTargetGroup: "vsechny-kategorie",
  },
  {
    id: "webinar-dekarbonizace",
    code: "4.1.3.2",
    themes: ["4.1.3"],
    methods: "Prezentace expertů, Q&A sekce, breakout rooms, diskusní metody s reflexí vlastních předpokladů a kritickým přehodnocením postojů k dekarbonizaci, peer-to-peer učení",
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
    themes: ["4.1.3"],
    methods: "Facilitované diskuse, brainstorming, visioning, situační metody, týmové řešení problémů, expertní diskuse, networking",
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
    themes: ["4.1.3"],
    methods: "Facilitované diskuse, brainstorming, týmové řešení problémů, expertní diskuse, networking",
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
    themes: ["4.1.2", "4.1.3"],
    methods: "Rozhovory s experty, narativní vysvětlování, výzvy ke generování vlastního obsahu posluchači",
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
    urlHint: "Podcast: https://2050podcast.cz/epizody/…",
    reachPlatforms: ["Spotify for Creators", "Apple Podcasts Connect"],
    // Délka dílu se načítá z RSS feedu podcastu (itunes:duration).
    metadata: { parser: "2050-podcast", rssUrl: "https://anchor.fm/s/1039e0eb8/podcast/rss" },
    defaultAgeTargetGroup: "vsechny-kategorie",
  },
  {
    id: "zive-nahravani-podcastu",
    code: "4.1.0.2",
    themes: ["4.1.2", "4.1.3"],
    methods: "Rozhovory s experty, Q&A, narativní vysvětlování, živé nahrávání, crowdsourcing",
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
    themes: ["4.1.5", "4.1.3"],
    methods: "Přednášky a diskuse, týmová práce, projektové učení, evokační a reflexní aktivity, peer to peer učení, plánování přenosu poznatků do praxe",
    label: "Kurz ochrany klimatu",
    shortLabel: "Kurz ochrany klimatu",
    kind: "akce",
    form: "prezencni",
    runs: 2,
    // Celý dvoudenní kurz = jedna akce v AMOS = 1 akce v 510 172 (k datu konce).
    unitsPerRun: 1,
    multiDay: true,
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
    themes: ["4.1.5", "4.1.2", "4.1.3"],
    methods: "Přednášky a diskuse s experty, týmová práce, projektové učení, peer to peer učení, evokační a reflexní aktivity, testování přenosu poznatků do praxe",
    label: "Akademie ochrany klimatu",
    shortLabel: "Akademie ochrany klimatu",
    kind: "akce",
    form: "prezencni",
    runs: 2,
    // Celý běh Akademie (10 setkání) = jedna akce v AMOS (přihlašuje se na celý
    // kurz). Do 510 172 se započítá k datu konce, tj. až skončí.
    unitsPerRun: 1,
    multiDay: true,
    unitLabel: "běh kurzu",
    scope: "dlouhodobý kurz o 10 setkáních (130 hodin vzdělávání)",
    topics: ["prakticke-kompetence", "regulatorni-prostredi", "dekarbonizace"],
    sdpKind: "vzdelavaci-programy-pro-dospele",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 40,
  },
] as const satisfies readonly ZppOutputConfig[];

// Indikátory povinné k naplnění dle ZPP (kódy jsou dané výzvou, cílové
// hodnoty projektem). Role určuje, co AMOS u indikátoru počítá:
//  akce   – osvětové akce (součet četností výstupů musí odpovídat cíli),
//  osoby  – unikátní osoby,
//  produkt – soubor příkladů dobré praxe (stav příkladů),
//  organizace – podporované organizace (jen informace).
export type IndicatorRole = "organizace" | "akce" | "produkt" | "osoby";

export interface IndicatorConfig {
  role: IndicatorRole;
  code: string;
  name: string;
  target: number;
  unit: string;
  note?: string;
}

export const INDICATORS: readonly IndicatorConfig[] = [
  { role: "organizace", code: "510 105", name: "Počet podporovaných organizací v CŽU", target: 2, unit: "organizace", note: "Příjemce a partner projektu. Naplněno vydáním právního aktu, vykázáno v 1. ZoR." },
  { role: "akce", code: "510 172", name: "Počet osvětových akcí", target: 33, unit: "akce" },
  { role: "produkt", code: "521 005", name: "Počet vytvořených produktů CŽU", target: 1, unit: "produkt", note: "Soubor příkladů dobré praxe." },
  // Cíl zahrnuje i členy online komunity (Discord), kteří se evidují jen počtem.
  { role: "osoby", code: "525 105", name: "Počet osob ovlivněných intervencí CŽU", target: 897, unit: "osoby" },
];

export function indicator(role: IndicatorRole): IndicatorConfig {
  const i = INDICATORS.find((x) => x.role === role);
  if (!i) throw new Error(`V config/projekt.ts chybí indikátor s rolí "${role}".`);
  return i;
}

// Údaje o projektu pro přílohy ZoR (Soupiska 510 172, Přehled účastníků 525 105).
export const PROJECT_REPORTING = {
  // Číslo KA v číselníku vzoru Soupisky (list "KA témata").
  keyActivityCode: "KA_4_1",
  // Přesné texty témat podaktivity z číselníku vzoru Soupisky.
  themeLabels: {
    "4.1.2": "4.1.2 Zvyšování povědomí o utváření regulatorního prostředí a zvyšování povědomí o přípravě a schvalování legislativy v oblasti klimatu a energetiky ",
    "4.1.3": "4.1.3 Zvyšování povědomí o dekarbonizaci a spravedlivé transformaci ",
    "4.1.5": "4.1.5 Aktivity zaměřené na praktické kompetence, dovednosti a schopnosti občanů pro udržitelné jednání ",
  } as Record<string, string>,
} as const;

// Harmonogram zpráv o realizaci (sledovaná období). Zadává se začátek
// projektu, délka období v měsících a konec projektu; období se z toho
// dopočítají (každé končí posledním dnem měsíce, poslední končí koncem
// projektu). Z toho se počítají předvolby období a „Pořadové číslo ZoR".
export interface ZorScheduleConfig {
  projectStart: string; // YYYY-MM-DD
  periodMonths: number;
  projectEnd: string; // YYYY-MM-DD
  // Nepovinné: konec 1. období, pokud je jiný než periodMonths od začátku
  // (např. kratší první období, aby další končila v únoru a srpnu).
  firstPeriodEnd?: string;
}

export const ZOR_SCHEDULE: ZorScheduleConfig = {
  projectStart: "2026-04-01",
  periodMonths: 6,
  projectEnd: "2028-12-31",
  // 1. ZoR projektu Fakt o klimatu končí 31. 8. 2026 (5 měsíců), další období
  // pak vždy po 6 měsících do konce února a srpna.
  firstPeriodEnd: "2026-08-31",
};

// Nabídka zdrojů dat pro dosah dílů (RgŠ30) – formulář je napovídá, aby se
// zdroje v podkladech k ZoR jmenovaly jednotně.
export const REACH_SOURCES = [
  "Google Analytics",
  "YouTube",
  "Spotify for Creators",
  "Apple Podcasts Connect",
] as const;
