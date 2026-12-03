// Konfigurace projektu – výstupy dle Základních parametrů projektu (ZPP) a
// cílové hodnoty indikátorů. Toto je jediné místo, které se mění při nasazení
// AMOS pro jiný projekt nebo jiného zadavatele: názvy, čísla výstupů,
// četnosti (= příspěvek do indikátoru 510 172 Počet osvětových akcí), počty
// dílčích akcí/dílů v sérii, rozsah, forma a mapování na SDP.
//
// Zdroj pro tento projekt (NaZemi, z. s., CZ.02.02.05/00/24_038/0016531,
// aktivita 4.2): 16531_Zakladni_parametry_projektu.pdf (tabulky Výstupy
// podaktivity 4.2 a Výstupy aktivity 4), Rozhodnutí o poskytnutí dotace
// (termíny), žádost o podporu (SDP) a Podrobný popis realizace aktivit
// (počty účastníků, struktura programů).
//
// Pravidla počítání: součet runs všech výstupů = cílová hodnota 510 172 (191).
// ZPP NaZemi uvádí u online výstupů četnost po jednotlivých kusech
// (25 zpravodajů, 50 příspěvků, 5 textů, 30 stránek), proto je každý kus
// samostatný běh (runs = počet, unitsPerRun = 1). Takový díl se do 510 172
// započítá automaticky k datu zveřejnění, bez ručního uzavírání.
//
// Klíče `id` jsou uložené ve Firestore (EventDoc.eventType,
// OutputItemDoc.seriesType) – existující id neměňte, jen přidávejte nová.

import type { AgeTargetGroup, SdpChannel, SdpEventKind, SdpTopic } from "@/lib/types";

// ---------- Projekt ----------

export const PROJECT = {
  name: "Transformací k udržitelnosti",
  regNumber: "CZ.02.02.05/00/24_038/0016531",
  // Stránka projektu na webu příjemce (povinná publicita).
  // TODO: doplnit konkrétní stránku projektu na nazemi.cz.
  infoUrl: "https://nazemi.cz",
  // Povinná publicita – obrázek s logy EU a MŠMT a text o spolufinancování.
  // Logolink OP JAK (EU + MŠMT) je pro všechny příjemce stejný; soubor v public/.
  publicityImageUrl: "/eu-msmt-publicita.jpg",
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
  // ---------- Téma 4.2.1 – fakty podložené informace, informovanost ----------
  {
    id: "participativni-prednaska",
    code: "4.2.1.1",
    themes: ["4.2.1"],
    methods: "Výklad, diskuze, debata, práce s textem, skupinová práce, tvorba akčního plánu, reflexe, think-pair-share, kruh, strom problému, systémový ledovec, mapování stakeholderů, individuální psaní, hlasování, tři horizonty",
    label: "Participativní přednášky a semináře",
    shortLabel: "Přednáška / seminář",
    kind: "akce",
    form: "prezencni",
    runs: 35,
    unitsPerRun: 1,
    unitLabel: "přednáška",
    // ZPP: 2 hodiny; Podrobný popis uvádí 60–180 min podle formátu.
    scope: "2 hodiny",
    durationMinutes: { min: 120 },
    topics: ["fakty-o-klimaticke-zmene"],
    sdpKind: "workshopy",
    defaultAgeTargetGroup: "produktivni-vek",
    // Žádost, popis produktu: „Participativní přednášky a semináře (1000 lidí)“.
    participantsTarget: 1000,
  },
  {
    id: "newsletter",
    code: "4.2.1.2",
    themes: ["4.2.1"],
    methods: "Různé varianty reflexe – jedna věta pro sebe, teploměr souhlasu, mikrozávazek, kde to vidím kolem sebe, jak bych to mohl u sebe aplikovat, kde jsem na škále. Minitest. Anketa.",
    label: "E-mailové zpravodaje (newslettery)",
    shortLabel: "Zpravodaj",
    kind: "obsah",
    form: "online",
    runs: 25,
    unitsPerRun: 1,
    unitLabel: "zpravodaj",
    scope: "1 mailing list, 25 zpravodajů",
    topics: ["fakty-o-klimaticke-zmene"],
    sdpKind: "jine",
    sdpKindOther: "E-mailové zpravodaje (newslettery)",
    channel: "email-newslettery",
    urlHint: "Odkaz na webovou verzi zpravodaje",
    reachPlatforms: ["Ecomail"],
    defaultAgeTargetGroup: "produktivni-vek",
  },
  {
    id: "kampan-socialni-site",
    code: "4.2.1.3",
    themes: ["4.2.1"],
    methods: "Různé varianty reflexe – jedna věta pro sebe, teploměr souhlasu, mikrozávazek, kde to vidím kolem sebe, jak bych to mohl u sebe aplikovat, kde jsem na škále. Minitest. Anketa.",
    label: "Kampaň na sociálních sítích",
    shortLabel: "Příspěvek na sociálních sítích",
    kind: "obsah",
    form: "online",
    runs: 50,
    unitsPerRun: 1,
    unitLabel: "příspěvek",
    scope: "2 profily na sociálních sítích, 50 příspěvků",
    topics: ["fakty-o-klimaticke-zmene"],
    // Žádost uvádí u RgŠ28 Profily na sociálních sítích i Webové kampaně;
    // ZPP výstup nazývá kampaní. K ověření s NaZemi.
    sdpKind: "profily-socialni-site",
    // Profily na Facebooku a Instagramu (nazemi_brno); RgŠ30 jde jen jedna
    // hodnota na výstup, zvolen Instagram. K ověření s NaZemi.
    channel: "instagram",
    urlHint: "Odkaz na příspěvek (Instagram / Facebook)",
    reachPlatforms: ["Instagram", "Facebook"],
    defaultAgeTargetGroup: "mladez",
  },
  {
    id: "popularne-naucny-text",
    code: "4.2.1.4",
    themes: ["4.2.1"],
    methods: "Různé varianty reflexe – jedna věta pro sebe, teploměr souhlasu, mikrozávazek, kde to vidím kolem sebe, jak bych to mohl u sebe aplikovat, kde jsem na škále. Minitest. Anketa.",
    label: "Publikace populárně naučných textů",
    shortLabel: "Populárně naučný text",
    kind: "obsah",
    form: "online",
    runs: 5,
    unitsPerRun: 1,
    unitLabel: "text",
    scope: "1 web, 5 textů",
    topics: ["fakty-o-klimaticke-zmene"],
    sdpKind: "weby-webove-zalozky",
    channel: "blogy",
    urlHint: "Odkaz na publikovaný text",
    reachPlatforms: ["Google Analytics"],
    defaultAgeTargetGroup: "produktivni-vek",
  },
  {
    id: "webova-knihovna",
    code: "4.2.1.5",
    themes: ["4.2.1"],
    methods: "Různé varianty reflexe – jedna věta pro sebe, teploměr souhlasu, mikrozávazek, kde to vidím kolem sebe, jak bych to mohl u sebe aplikovat, kde jsem na škále. Minitest. Anketa.",
    label: "Webová knihovna",
    shortLabel: "Stránka webové knihovny",
    kind: "obsah",
    form: "online",
    runs: 30,
    unitsPerRun: 1,
    unitLabel: "stránka",
    scope: "1 web, 30 informačních stránek",
    topics: ["fakty-o-klimaticke-zmene"],
    sdpKind: "weby-webove-zalozky",
    channel: "web-informace",
    urlHint: "Web: https://nazemi.cz/…",
    reachPlatforms: ["Google Analytics"],
    defaultAgeTargetGroup: "produktivni-vek",
  },

  // ---------- Téma 4.2.2 – praktické kompetence pro udržitelné jednání ----------
  {
    id: "generace-symbiocen",
    code: "4.2.2.1",
    themes: ["4.2.2"],
    methods: "Zážitková pedagogika, diskuze, sebereflexe, skupinová práce, kritické čtení textu, open space, nástroje systémového myšlení, akční plánování, exkurze, imaginativní cvičení, mentoring",
    label: "Generace symbiocén (vzdělávací program pro mládež)",
    shortLabel: "Generace symbiocén",
    kind: "akce",
    form: "prezencni",
    runs: 2,
    // Celý běh (5 víkendovek po 3 dnech) = jedna akce v AMOS, do 510 172 se
    // započítá k datu konce.
    unitsPerRun: 1,
    multiDay: true,
    unitLabel: "běh programu",
    scope: "15 dnů vzdělávání (5 víkendovek čt–ne)",
    topics: ["prakticke-kompetence"],
    sdpKind: "jine",
    sdpKindOther: "Vzdělávací programy pro mladé",
    defaultAgeTargetGroup: "mladez",
    participantsTarget: 40,
  },
  {
    id: "akademie-transformace",
    code: "4.2.2.2",
    themes: ["4.2.2"],
    methods: "Diskuze, sebereflexe, skupinová práce, kritické čtení textu, open space, nástroje systémového myšlení, akční plánování, exkurze, imaginativní cvičení, mentoring",
    label: "Akademie transformace (vzdělávací program pro dospělé)",
    shortLabel: "Akademie transformace",
    kind: "akce",
    form: "prezencni",
    runs: 2,
    // Celý běh (2 víkendy + 4 jednodenní setkání) = jedna akce v AMOS.
    unitsPerRun: 1,
    multiDay: true,
    unitLabel: "běh programu",
    scope: "8 dnů vzdělávání",
    topics: ["prakticke-kompetence"],
    sdpKind: "vzdelavaci-programy-pro-dospele",
    defaultAgeTargetGroup: "produktivni-vek",
    participantsTarget: 40,
  },

  // ---------- Téma 4.2.3 – aktivní účast na regionální a místní úrovni ----------
  {
    id: "inspiracni-forum",
    code: "4.2.3.1",
    themes: ["4.2.3"],
    methods: "Diskuze, živá knihovna, open space, řízená imaginace, skupinová práce, sebereflexe, prezentace, workshop, kritické čtení textu, akční plánování",
    label: "Inspirační fórum",
    shortLabel: "Inspirační fórum",
    kind: "akce",
    form: "prezencni",
    runs: 1,
    unitsPerRun: 1,
    multiDay: true,
    unitLabel: "fórum",
    scope: "3 dny vzdělávání",
    topics: ["aktivni-ucast-regionalni"],
    sdpKind: "konference",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 80,
  },
  {
    id: "aktivizacni-exkurze",
    code: "4.2.3.2",
    themes: ["4.2.3"],
    methods: "Exkurze, diskuze, skupinová práce, networking, sebereflexe, prezentace, akční kroky, ProAction café",
    label: "Aktivizační exkurze",
    shortLabel: "Aktivizační exkurze",
    kind: "akce",
    form: "prezencni",
    runs: 10,
    unitsPerRun: 1,
    unitLabel: "exkurze",
    scope: "3 hodiny",
    durationMinutes: { min: 180 },
    topics: ["aktivni-ucast-regionalni"],
    sdpKind: "workshopy",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 50,
  },

  // ---------- Téma 4.2.4 – diskuze o boji proti klimatickým změnám ----------
  {
    id: "pobyty-venku",
    code: "4.2.4.1",
    themes: ["4.2.4"],
    methods: "Výklad, Deep Time Walk, pozorování, smyslové poznávání, pocitové mapy, tvůrčí psaní, práce s textem, plánování budoucností, reflexe, řízená imaginace",
    label: "Pobyty venku s dospělými",
    shortLabel: "Pobyt venku",
    kind: "akce",
    form: "prezencni",
    runs: 20,
    unitsPerRun: 1,
    unitLabel: "workshop",
    scope: "3 hodiny",
    durationMinutes: { min: 180 },
    topics: ["diskuze-klima"],
    sdpKind: "workshopy",
    defaultAgeTargetGroup: "produktivni-vek",
  },
  {
    id: "participativni-setkani",
    code: "4.2.4.2",
    themes: ["4.2.4"],
    methods: "Open Space Technology, World Café, Pro Action Café, Fishbowl",
    label: "Participativní setkání",
    shortLabel: "Participativní setkání",
    kind: "akce",
    form: "prezencni",
    runs: 10,
    unitsPerRun: 1,
    unitLabel: "setkání",
    scope: "4 hodiny",
    durationMinutes: { min: 240 },
    topics: ["diskuze-klima"],
    sdpKind: "diskuzni-fora",
    defaultAgeTargetGroup: "vsechny-kategorie",
    participantsTarget: 500,
  },

  // ---------- Výstupy aktivity 4 ----------
  {
    // ZPP ho vede v tabulce Výstupy aktivity 4 s četností 1 a započítává ho
    // do 510 172 (190 + 1 = 191).
    id: "metodika-greencomp",
    code: "4.2.0.1",
    themes: ["4.2"],
    methods: "Psaný text, graficky atraktivní, ve formě publikace",
    label: "Otestovaná metodika rozvíjení kompetencí udržitelnosti dle GreenComp",
    shortLabel: "Metodika GreenComp",
    kind: "obsah",
    form: "hybridni",
    runs: 1,
    unitsPerRun: 1,
    unitLabel: "publikace",
    scope: "1 publikace, vytištěná i umístěná na webové stránce",
    topics: ["prakticke-kompetence"],
    sdpKind: "sdileni-dobre-praxe",
    channel: "web-informace",
    urlHint: "Odkaz na publikaci na nazemi.cz",
    reachPlatforms: ["Google Analytics"],
    defaultAgeTargetGroup: "vsechny-kategorie",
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
  { role: "organizace", code: "510 105", name: "Počet podporovaných organizací v CŽU", target: 1, unit: "organizace", note: "Příjemce (projekt je bez partnera)." },
  { role: "akce", code: "510 172", name: "Počet osvětových akcí", target: 191, unit: "akce" },
  { role: "produkt", code: "521 005", name: "Počet vytvořených produktů CŽU", target: 1, unit: "produkt", note: "Soubor 12 příkladů dobré praxe, zveřejnění na nazemi.cz." },
  { role: "osoby", code: "525 105", name: "Počet osob ovlivněných intervencí CŽU", target: 1880, unit: "osoby" },
];

export function indicator(role: IndicatorRole): IndicatorConfig {
  const i = INDICATORS.find((x) => x.role === role);
  if (!i) throw new Error(`V config/projekt.ts chybí indikátor s rolí "${role}".`);
  return i;
}

// Údaje o projektu pro přílohy ZoR (Soupiska 510 172, Přehled účastníků 525 105).
export const PROJECT_REPORTING = {
  // Číslo KA v číselníku vzoru Soupisky (list "KA témata").
  keyActivityCode: "KA_4_2",
  // Přesné texty témat podaktivity z číselníku vzoru Soupisky (včetně mezer na konci).
  themeLabels: {
    "4.2.1": "4.2.1 Akce zaměřené na zvýšení podílu občanů, kteří mají dostatečné a fakty podložené informace o klimatické změně, a zlepšení informovanosti občanů v otázkách udržitelného rozvoje ",
    "4.2.2": "4.2.2 Aktivity zaměřené na rozvoj praktických znalostí, dovedností a schopností občanů pro udržitelné jednání ",
    "4.2.3": "4.2.3 Podpora aktivní účasti občanů na řešení otázek spojených s udržitelným rozvojem na regionální a místní úrovni  ",
    "4.2.4": "4.2.4 Podpora diskuze o boji proti klimatickým změnám a rozvoje znalostí, dovedností a schopností občanů ve vztahu k možnostem zmírňování jejich příčin a dopadů ",
    "4.2": "4.2 Aktivity zaměřené na lepší informovanost a rozvoj kompetencí občanů v otázkách klimatické změny a udržitelného rozvoje ",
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
  // Rozhodnutí o poskytnutí dotace: fyzická realizace 1. 6. 2026 – 31. 12. 2028.
  // TODO: ověřit s NaZemi konec 1. sledovaného období (firstPeriodEnd).
  projectStart: "2026-06-01",
  periodMonths: 6,
  projectEnd: "2028-12-31",
};

// Nabídka zdrojů dat pro dosah dílů (RgŠ30) – formulář je napovídá, aby se
// zdroje v podkladech k ZoR jmenovaly jednotně.
export const REACH_SOURCES = [
  "Google Analytics",
  "Ecomail",
  "Mailchimp",
  "Instagram",
  "Facebook",
] as const;
