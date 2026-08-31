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
  createdAt: number; // epoch ms
}
