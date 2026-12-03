// Datové typy pro Firestore kolekce

import { ZPP_OUTPUTS, type ZppOutputConfig } from "@/config/projekt";

export type AgeCategory = 1 | 2 | 3; // 1 = 15–29 let, 2 = 30–64 let, 3 = 65 a více let

// Typy akcí a obsahových výstupů jsou dané výstupy projektu v src/config/projekt.ts
// (jeden číselník pro typ akce i "Druh a číslo výstupu" na prezenční listině).
type ZppOutput = (typeof ZPP_OUTPUTS)[number];
export type EventType = Extract<ZppOutput, { kind: "akce" }>["id"];
export type OutputSeriesType = Extract<ZppOutput, { kind: "obsah" }>["id"];
export type CommunityType = Extract<ZppOutput, { kind: "komunita" }>["id"];

// Filtrujeme přes obecný typ ZppOutputConfig: projekt nemusí mít výstup
// každého druhu (např. jen akce, bez obsahu) a zúžený typ by pak byl never.
const allOutputs: readonly ZppOutputConfig[] = ZPP_OUTPUTS;
const akceOutputs = allOutputs.filter((o) => o.kind === "akce");
const obsahOutputs = allOutputs.filter((o) => o.kind === "obsah");

export const EVENT_TYPES = akceOutputs.map((o) => o.id) as EventType[];

export const EVENT_TYPE_LABELS = Object.fromEntries(
  akceOutputs.map((o) => [o.id, o.shortLabel])
) as Record<EventType, string>;

// Typy akcí, u kterých má smysl evidovat URL záznamu (podcast/webinář).
export const RECORDING_URL_EVENT_TYPES = akceOutputs
  .filter((o) => "recordingUrl" in o && o.recordingUrl)
  .map((o) => o.id) as EventType[];

export type RegistrationStatus =
  | "participant"
  | "substitute"
  | "no-show"
  | "cancelled";

// Cílová věková skupina akce/výstupu pro vykazování SDP OPJAK_RgŠ29.
// Nezávislé na skutečném věkovém složení účastníků (to eviduje AgeCategory u registrací) –
// jde o to, na jakou skupinu byla akce/výstup zaměřen(a).
export type AgeTargetGroup = "mladez" | "produktivni-vek" | "seniori" | "vsechny-kategorie";

export const AGE_TARGET_GROUP_LABELS: Record<AgeTargetGroup, string> = {
  mladez: "Mládež",
  "produktivni-vek": "Produktivní věk",
  seniori: "Senioři",
  "vsechny-kategorie": "Všechny kategorie věku",
};

// Dosah/interakce na jedné platformě (SDP OPJAK_RgŠ30), např. { platform: "Spotify", count: 800 }.
export interface ReachEntry {
  platform: string;
  count: number;
}

export interface Utm {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
}

export interface EventDoc {
  id: string;
  eventNumber?: number; // pořadové číslo akce pro krátkou URL (adresa AMOS/{n})
  slug: string;
  name: string;
  eventType: EventType;
  date: string; // ISO datum akce, YYYY-MM-DD (u vícedenní akce první den)
  endDate?: string; // YYYY-MM-DD – poslední den vícedenní akce (kurz, Akademie)
  startTime: string; // HH:mm
  endTime?: string; // HH:mm (volitelné)
  location: string;
  isOnline: boolean;
  isOpjak?: boolean; // akce v rámci OP JAK → zobrazují se loga a texty publicity (výchozí ano)
  descriptionHtml: string;
  lecturers?: string;
  moreInfoUrl?: string;
  recordingUrl?: string; // URL záznamu (živé nahrávání podcastu, webináře)
  outputTypeAndNumber?: string; // zastaralé – "Druh a číslo výstupu" se nově odvozuje z eventType (config/projekt.ts)
  seriesRun?: number; // u výstupů s četností > 1 tvořených sérií (např. 2 běhy webinářů): číslo běhu 1..runs
  signedCount?: number; // počet podpisů na prezenční listině – kontrola souladu s počtem účastníků v AMOS
  ageTargetGroup?: AgeTargetGroup; // SDP OPJAK_RgŠ29 – cílová věková skupina akce
  capacity: number;
  registrationClosed?: boolean; // ruční tvrdé uzavření: nelze se vůbec přihlásit (přebíjí substitutesOnly)
  substitutesOnly?: boolean; // ruční přepnutí: i při volné kapacitě brát všechny jako náhradníky
  registrationDeadline?: string; // ISO datetime; jinak default = den akce −1 h
  ogImageUrl?: string;
  confirmationEmailText: string;
  substituteEmailText: string;
  participantCount: number; // počet aktivních účastníků (status === participant)
  demo?: boolean; // testovací data (src/lib/demoData.ts), mažou se tlačítkem v administraci
  createdAt: number; // epoch ms
}

export interface RegistrationDoc {
  id: string;
  eventId: string;
  firstName: string;
  lastName: string;
  email: string; // "" = bez e-mailu (typicky prezenční listina z offline akce)
  aboutYou?: string;
  ageCategory: AgeCategory;
  // Věk není od účastníka (přidán z reportu docházky); Kontrola ZoR na to
  // upozorní, oprava věku v detailu akce příznak zruší.
  ageUnverified?: boolean;
  newsletterConsent: boolean;
  status: RegistrationStatus;
  utm: Utm;
  cancelToken: string;
  ecomailSynced: boolean;
  attendedMinutes?: number; // reálná délka účasti z reportu (Zoom); nastaveno až po zpracování docházky
  createdAt: number; // epoch ms
}

export interface BulkRow {
  firstName: string;
  lastName: string;
  email: string; // "" = bez e-mailu
  ageCategory: AgeCategory;
}

export interface FeedbackDoc {
  id: string;
  eventId: string;
  q1: number; // 1–5
  q2: number;
  q3: number;
  q4: number;
  q5?: string; // co mělo největší hodnotu
  q6?: string; // co zlepšit
  email?: string; // nepovinný kontakt (oddíl 2)
  newsletterConsent: boolean;
  createdAt: number;
}

export const AGE_CATEGORY_LABELS: Record<AgeCategory, string> = {
  1: "15–29 let",
  2: "30–64 let",
  3: "65 a více let",
};

export const STATUS_LABELS: Record<RegistrationStatus, string> = {
  participant: "účastník/účastnice",
  substitute: "náhradník/náhradnice",
  "no-show": "neúčastník/neúčastnice",
  cancelled: "zrušeno",
};

// ---------- SDP (podklady pro vykazování do ISKP21+, viz lib/sdp.ts) ----------
// Číselníkové typy a popisky – bez "server-only", používají je i formuláře.

// Číselníky SDP výzvy 02_24_038 (aktivita 4.1) dle ISKP21+ / vzoru Soupisky.
// Projekt si v src/config/projekt.ts u každého výstupu vybírá varianty; u
// varianty "jine" uvádí i text (pole „Text" v ISKP).

// OPJAK_RgŠ27 – Téma akcí občanského vzdělávání.
export type SdpTopic =
  | "politika-soudrznosti"
  | "regulatorni-prostredi"
  | "prakticke-kompetence"
  | "diskuze-klima"
  | "participace-narodni"
  | "aktivni-ucast-regionalni"
  | "dekarbonizace"
  | "udrzitelny-rozvoj-zelena-dohoda"
  | "fakty-o-klimaticke-zmene"
  | "jine";

export const SDP_TOPIC_LABELS: Record<SdpTopic, string> = {
  "politika-soudrznosti": "Politika soudržnosti a společná zemědělská politika",
  "regulatorni-prostredi": "Regulatorní prostředí, legislativa pro klima a energetiku",
  "prakticke-kompetence": "Praktické kompetence a dovednosti pro udržitelné jednání",
  "diskuze-klima": "Diskuze ke klimatickým změnám a jejich příčiny a dopady",
  "participace-narodni": "Participace na řešení otázek udržitelnosti na národní úrovni",
  "aktivni-ucast-regionalni": "Aktivní účast na udržitelném rozvoji na regionální a místní úrovni",
  dekarbonizace: "Dekarbonizace a spravedlivá transformace",
  "udrzitelny-rozvoj-zelena-dohoda": "Udržitelný rozvoj a Zelená dohoda pro Evropu",
  "fakty-o-klimaticke-zmene": "Fakty podložené informace o klimatické změně",
  jine: "Jiné - upřesněte",
};

// OPJAK_RgŠ28 – Typ osvětové akce občanského vzdělávání.
export const SDP_EVENT_KIND_LABELS = {
  "vzdelavaci-programy-pro-dospele": "Vzdělávací programy pro dospělé",
  "prednasky-cykly": "Přednášky a ucelené cykly přednášek",
  besedy: "Besedy",
  workshopy: "Workshopy",
  "kulate-stoly": "Kulaté stoly",
  "diskuzni-fora": "Diskuzní fóra",
  konference: "Konference",
  "obcanska-shromazdeni": "Občanská shromáždění",
  "platformy-participace": "Nově ustavené funkční platformy pro občanskou participaci, samosprávu apod.",
  "cykly-osvetovych-akci": "Cykly osvětových akcí",
  "letni-skoly": "Letní školy pro dospělé a mládež",
  "zazitkove-akce": "Zážitkové vzdělávací akce",
  "vzdelavaci-audiovizualni-projekce": "Vzdělávací audiovizuální projekce",
  webinare: "Webináře",
  podcasty: "Podcasty",
  "weby-webove-zalozky": "Weby, webové záložky",
  "profily-socialni-site": "Profily na sociálních sítích",
  "webove-kampane": "Webové kampaně, kvízy, ankety",
  "expozice-vystavy": "Expozice a výstavy (včetně putovních)",
  "dobrovolnicke-akce": "Dobrovolnické akce",
  "mezigeneracni-programy": "Zážitkové programy s mezigeneračním zaměřením",
  "sdileni-dobre-praxe": "Sdílení dobré praxe",
  jine: "Jiné - upřesněte",
} as const;
export type SdpEventKind = keyof typeof SDP_EVENT_KIND_LABELS;

// OPJAK_RgŠ30 – Způsob komunikace s cílovou skupinou ("jine" lze použít
// opakovaně, pokaždé s jiným textem).
export const SDP_CHANNEL_LABELS = {
  "osobni-komunikace": "Osobní komunikace",
  videokonference: "Videokonference",
  "webinare-kanal": "Webináře",
  youtube: "Videa na Youtube",
  "podcasty-platformy": "Podcasty na různých platformách",
  "web-informace": "Informace na webu",
  blogy: "Blogy",
  facebook: "Facebook",
  instagram: "Instagram",
  "x-twitter": "X (Twitter)",
  "email-komunikace": "E-mailová komunikace",
  "email-newslettery": "E-mailové newslettery",
  jine: "Jiné - upřesněte",
} as const;
export type SdpChannel = keyof typeof SDP_CHANNEL_LABELS;

// Obsahové série (výstupy bez účastníků/registrací) – dané výstupy projektu
// s kind "obsah" v src/config/projekt.ts.
export const OUTPUT_SERIES_TYPES = obsahOutputs.map((o) => o.id) as OutputSeriesType[];

export const OUTPUT_SERIES_LABELS = Object.fromEntries(
  obsahOutputs.map((o) => [o.id, o.label])
) as Record<OutputSeriesType, string>;

// Plánovaný počet dílů za celý projekt (díly v sérii × četnost).
export const OUTPUT_SERIES_TARGETS = Object.fromEntries(
  obsahOutputs.map((o) => [o.id, o.unitsPerRun * o.runs])
) as Record<OutputSeriesType, number>;

// Číslo výstupu dle Základních parametrů projektu.
export const OUTPUT_SERIES_CODES = Object.fromEntries(
  obsahOutputs.map((o) => [o.id, o.code])
) as Record<OutputSeriesType, string>;

export interface OutputItemDoc {
  id: string;
  seriesType: OutputSeriesType;
  title: string;
  description: string;
  url: string;
  author: string; // prostý text, i více jmen
  date: string; // ISO datum YYYY-MM-DD
  ageTargetGroup?: AgeTargetGroup; // SDP OPJAK_RgŠ29 – cílová věková skupina výstupu
  reach?: ReachEntry[]; // SDP OPJAK_RgŠ30 – dosah/interakce po platformách
  topic?: string; // zastaralé – téma (RgŠ27) se nově bere ze série v config/projekt.ts
  durationMinutes?: number; // délka dílu (podcast, video) – kontrola rozsahu dle ZPP
  demo?: boolean; // testovací data (src/lib/demoData.ts)
  createdAt: number; // epoch ms
}

// Ruční uzavření série (běhu) výstupu – teprve pak se série počítá jako
// 1 akce do indikátoru 510 172 a do SDP RgŠ27–29. Doc id = `${outputId}__${run}`.
export interface SeriesRunDoc {
  id: string;
  outputId: string; // id výstupu z config/projekt.ts
  run: number; // 1..runs
  completedDate: string; // YYYY-MM-DD – datum dokončení (rozhoduje o zařazení do období)
  note?: string;
  createdAt: number;
}

// Člen online komunity registrovaný přes veřejný formulář (/klimadiscord).
export interface CommunityMemberDoc {
  id: string;
  outputId: string; // id výstupu (kind "komunita") z config/projekt.ts
  firstName: string;
  lastName: string;
  email: string;
  ageCategory: AgeCategory;
  discordName?: string; // uživatelské jméno na Discordu – pro spárování moderátory
  newsletterConsent: boolean;
  utm?: Utm;
  createdAt: number; // epoch ms – datum registrace = první účast pro 525 105
}

// Stav počtu členů online komunity (Discord) k datu – zadává se ručně.
export interface CommunitySnapshotDoc {
  id: string;
  outputId: string; // id výstupu (kind "komunita") z config/projekt.ts
  date: string; // YYYY-MM-DD
  count: number; // celkový počet členů k tomuto datu
  note?: string;
  createdAt: number;
}

// ---------- Příklady dobré praxe (produkt CŽU, indikátor 521 005) ----------
// Jeden příklad na jeden výstup ZPP (vzor Souboru příkladů dobré praxe).
// V AMOS se eviduje jen stav a odpovědnost, text příkladu je v dokumentu.
export type GoodPracticeStatus =
  | "nezahajeno"
  | "rozpracovano"
  | "revize-garant"
  | "korektura"
  | "odevzdano"
  | "pripominky-ro"
  | "schvaleno";

export const GOOD_PRACTICE_STATUS_LABELS: Record<GoodPracticeStatus, string> = {
  nezahajeno: "Nezahájeno",
  rozpracovano: "Rozpracováno",
  "revize-garant": "Revize garantem",
  korektura: "Korektura (jazyková a grafická)",
  odevzdano: "Odevzdáno ŘO",
  "pripominky-ro": "Připomínky ŘO",
  schvaleno: "Schváleno",
};

export const GOOD_PRACTICE_STATUSES = Object.keys(GOOD_PRACTICE_STATUS_LABELS) as GoodPracticeStatus[];

// Doc id = outputId.
export interface GoodPracticeDoc {
  id: string;
  outputId: string;
  status: GoodPracticeStatus;
  owner?: string; // vlastník výstupu – jméno v týmu
  authors?: string; // tvůrci výstupu
  guarantor?: string; // odborný garant výstupu
  workDocUrl?: string; // pracovní dokument (Disk)
  publishedUrl?: string; // kde je příklad zveřejněn
  plannedZor?: number; // ZoR, ve které má být odevzdán
  submittedZor?: number; // ZoR, ve které byl odevzdán
  finalDate?: string; // datum vzniku finální verze (YYYY-MM-DD)
  roComments?: string; // připomínky ŘO a jejich vypořádání (text nebo odkaz)
  note?: string;
  updatedAt: number;
}
