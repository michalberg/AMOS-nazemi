// Datové typy pro Firestore kolekce

export type AgeCategory = 1 | 2 | 3; // 1 = 15–29 let, 2 = 30–64 let, 3 = 65 a více let

export type EventType =
  | "webinar-explaineru"
  | "webinar-dekarbonizace"
  | "workshop-scenarioveho-planovani"
  | "workshop-mapovani-akteru"
  | "hackathon"
  | "world-cafe-workshop"
  | "zive-nahravani-podcastu"
  | "kratkodoby-kurz"
  | "dlouhodoby-kurz";

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  "webinar-explaineru": "Webinář k explainerům",
  "webinar-dekarbonizace": "Webinář k dekarbonizaci",
  "workshop-scenarioveho-planovani": "Workshop scénářového plánování",
  "workshop-mapovani-akteru": "Workshop mapování aktérů",
  hackathon: "Hackathon",
  "world-cafe-workshop": "World café workshop",
  "zive-nahravani-podcastu": "Živé nahrávání podcastu",
  "kratkodoby-kurz": "Krátkodobý kurz",
  "dlouhodoby-kurz": "Dlouhodobý kurz",
};

// Typy akcí, u kterých má smysl evidovat URL záznamu (podcast/webinář).
export const RECORDING_URL_EVENT_TYPES: EventType[] = [
  "zive-nahravani-podcastu",
  "webinar-explaineru",
  "webinar-dekarbonizace",
];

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
  eventNumber?: number; // pořadové číslo akce pro krátkou URL (akce.faktaoklimatu.cz/{n})
  slug: string;
  name: string;
  eventType: EventType;
  date: string; // ISO datum akce, YYYY-MM-DD
  startTime: string; // HH:mm
  endTime?: string; // HH:mm (volitelné)
  location: string;
  isOnline: boolean;
  isOpjak?: boolean; // akce v rámci OP JAK → zobrazují se loga a texty publicity (výchozí ano)
  descriptionHtml: string;
  lecturers?: string;
  moreInfoUrl?: string;
  recordingUrl?: string; // URL záznamu (živé nahrávání podcastu, webináře)
  outputTypeAndNumber?: string; // "Druh a číslo výstupu" pro prezenční listinu
  ageTargetGroup?: AgeTargetGroup; // SDP OPJAK_RgŠ29 – cílová věková skupina akce
  capacity: number;
  registrationClosed?: boolean; // ruční tvrdé uzavření: nelze se vůbec přihlásit (přebíjí substitutesOnly)
  substitutesOnly?: boolean; // ruční přepnutí: i při volné kapacitě brát všechny jako náhradníky
  registrationDeadline?: string; // ISO datetime; jinak default = den akce −1 h
  ogImageUrl?: string;
  confirmationEmailText: string;
  substituteEmailText: string;
  participantCount: number; // počet aktivních účastníků (status === participant)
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

// OPJAK_RgŠ27 – Téma akcí občanského vzdělávání. Plný číselník ISKP (viz
// soubory_grantu/PODANY_PROJEKT.pdf) – projekt reálně používá jen
// "regulatorni-prostredi" (4.1.2), "dekarbonizace" (4.1.3),
// "prakticke-kompetence" (4.1.5) a "jine-komunikace-o-zmene" (viz lib/sdp.ts).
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
  | "jine-komunikace-o-zmene";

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
  "jine-komunikace-o-zmene": "Jiné - upřesněte",
};

// Text do pole "Text" SDP, pokud je zvolena varianta "Jiné - upřesněte".
export const SDP_TOPIC_OTHER_TEXT: Partial<Record<SdpTopic, string>> = {
  "jine-komunikace-o-zmene": "(Efektivní) Komunikace o změně a ochraně klimatu",
};

// OPJAK_RgŠ28 – Typ osvětové akce občanského vzdělávání.
export type SdpEventKind =
  | "webinare"
  | "workshopy"
  | "podcasty"
  | "vzdelavaci-programy-pro-dospele"
  | "vzdelavaci-audiovizualni-projekce"
  | "weby-webove-zalozky"
  | "jine-hackathony"
  | "jine-video-explainery";

export const SDP_EVENT_KIND_LABELS: Record<SdpEventKind, string> = {
  webinare: "Webináře",
  workshopy: "Workshopy",
  podcasty: "Podcasty",
  "vzdelavaci-programy-pro-dospele": "Vzdělávací programy pro dospělé",
  "vzdelavaci-audiovizualni-projekce": "Vzdělávací audiovizuální projekce",
  "weby-webove-zalozky": "Weby, webové záložky",
  "jine-hackathony": "Jiné - upřesněte",
  "jine-video-explainery": "Jiné - upřesněte",
};

export const SDP_EVENT_KIND_OTHER_TEXT: Partial<Record<SdpEventKind, string>> = {
  "jine-hackathony": "Hackathony",
  "jine-video-explainery": "Video explainery",
};

// OPJAK_RgŠ30 – Způsob komunikace s cílovou skupinou. Omezeno na kanály,
// které projekt reálně používá (živé akce + weby/YouTube/podcast).
export type SdpChannel =
  | "osobni-komunikace"
  | "videokonference"
  | "webinare-kanal"
  | "youtube"
  | "podcasty-platformy"
  | "web-informace";

export const SDP_CHANNEL_LABELS: Record<SdpChannel, string> = {
  "osobni-komunikace": "Osobní komunikace",
  videokonference: "Videokonference",
  "webinare-kanal": "Webináře",
  youtube: "Videa na Youtube",
  "podcasty-platformy": "Podcasty na různých platformách",
  "web-informace": "Informace na webu",
};

// Obsahové série (výstupy bez účastníků/registrací) – pevný výčet daný
// projektem OP JAK, s cílovým počtem dílů dle Základních parametrů projektu.
export type OutputSeriesType = "graficky-explainer" | "video-explainer" | "podcast";

export const OUTPUT_SERIES_LABELS: Record<OutputSeriesType, string> = {
  "graficky-explainer": "Grafické explainery",
  "video-explainer": "Video explainery",
  podcast: "Podcastová série",
};

export const OUTPUT_SERIES_TARGETS: Record<OutputSeriesType, number> = {
  "graficky-explainer": 10,
  "video-explainer": 10,
  podcast: 25,
};

// Číslo výstupu dle Základních parametrů projektu OP JAK.
export const OUTPUT_SERIES_CODES: Record<OutputSeriesType, string> = {
  "graficky-explainer": "4.1.2.1",
  "video-explainer": "4.1.2.2",
  podcast: "4.1.0.1",
};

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
  topic?: string; // SDP OPJAK_RgŠ27 (hodnota z SdpTopic, viz lib/sdp.ts) – u podcastu se liší dílo od dílu, proto editovatelné
  createdAt: number; // epoch ms
}
