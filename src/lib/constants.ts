// Texty a konstanty projektu OPJAK – Fakta o klimatu

import type { AgeTargetGroup, EventType } from "./types";

// Doporučená (nikoliv vynucená) výchozí hodnota SDP RgŠ29 při zakládání akce –
// dle "Způsobu motivace a aktivizace cílové skupiny" v Podrobném popisu
// realizace aktivit: cílovou skupinou projektu jsou mládež (15–29) i produktivní
// věk (30–64) dohromady, senioři vůbec ne. U většiny aktivit se navíc obsah a
// metody vzdělávání mezi těmito dvěma skupinami záměrně nerozlišují – proto je
// výchozí hodnota "Všechny kategorie věku" (nejbližší číselníková hodnota pro
// "obě zapojené skupiny"), ne "Produktivní věk" – jinak by report RgŠ29 vyšel
// nesmyslně jako ~100 % produktivní věk. Jedinou zdokumentovanou výjimkou jsou
// Workshopy mapování stakeholderů, cílené téměř výhradně na produktivní věk.
export const DEFAULT_AGE_TARGET_GROUP: Record<EventType, AgeTargetGroup> = {
  "webinar-explaineru": "vsechny-kategorie",
  "webinar-dekarbonizace": "vsechny-kategorie",
  "workshop-scenarioveho-planovani": "vsechny-kategorie",
  "workshop-mapovani-akteru": "produktivni-vek",
  hackathon: "vsechny-kategorie",
  "world-cafe-workshop": "vsechny-kategorie",
  "zive-nahravani-podcastu": "vsechny-kategorie",
  "kratkodoby-kurz": "vsechny-kategorie",
  "dlouhodoby-kurz": "vsechny-kategorie",
};

export const PROJECT_NAME =
  "Dekarbonizujeme Česko: od kvalitních informací ke kvalitní diskusi";
export const PROJECT_REG_NUMBER = "CZ.02.02.05/00/24_038/0016419";
export const PROJECT_INFO_URL = "https://faktaoklimatu.cz/opjak";
export const GDPR_POLICY_URL = "https://faktaoklimatu.cz/gdpr";
export const PUBLICITY_IMAGE_URL =
  "https://faktaoklimatu.cz/assets-local/opjak/eu-msmt-publicita.jpg";
export const PUBLICITY_TEXT = "Tento projekt je spolufinancován Evropskou unií.";
// Dočasně michal.berg@ – schránka akce@ zatím neexistuje, později přepnout zpět.
export const CONTACT_EMAIL = "michal.berg@faktaoklimatu.cz";

// Druh a číslo výstupu (pro prezenční listinu) – uzavřený seznam dle projektu OP JAK
export const OUTPUT_TYPES = [
  "Workshopy mapování stakeholderů (4.1.2.5)",
  "Workshopy scénářového plánování (4.1.3.3)",
  "World Café Sessions (4.1.3.4)",
  "Hackathon (4.1.2.6)",
  "Série podcastů naživo (4.1.0.2)",
  "Kurz ochrany klimatu (4.1.0.3)",
  "Akademie ochrany klimatu (4.1.0.4)",
  "Série webinářů k explainerům (4.1.2.3)",
  "Série webinářů k dekarbonizaci a spravedlivé transformaci (4.1.3.2)",
] as const;

// Zástupný text, který se v textu e-mailu při odeslání nahradí názvem akce
export const EVENT_NAME_TOKEN = "{nazev_akce}";
// Zástupný text pro odkaz na formulář zpětné vazby
export const FEEDBACK_LINK_TOKEN = "{odkaz na formulář}";

// Otázky zpětné vazby se škálou 1–5
export const FEEDBACK_SCALE_QUESTIONS = [
  {
    key: "q1",
    text: "Byl pro Vás čas strávený na tomto semináři dobrou investicí?",
    low: "Naprostá ztráta času",
    high: "Skvěle investovaný čas",
  },
  {
    key: "q2",
    text: "Seznámil/a jste se s informacemi či metodami, které jsou pro Vás nové nebo staví téma do nového světla?",
    low: "Nic nového",
    high: "Velké množství nových podnětů",
  },
  {
    key: "q3",
    text: "Dokážete to, co jste se dnes dozvěděl/a, reálně využít ve své praxi nebo svém životě?",
    low: "Vůbec ne / nevyužitelné",
    high: "Okamžitě aplikovatelné",
  },
  {
    key: "q4",
    text: "Doporučil/a byste tento seminář (nebo další obdobně koncipované akce od Fakta o klimatu) svým kontaktům, kolegům či známým?",
    low: "Určitě ne",
    high: "Určitě ano",
  },
] as const;

// Otevřené (textové) otázky zpětné vazby
export const FEEDBACK_TEXT_QUESTIONS = [
  {
    key: "q5",
    text: "Co konkrétně pro Vás mělo dnes největší hodnotu? (Myšlenka, metoda, kontakt, AHA moment…)",
  },
  {
    key: "q6",
    text: "Pokud bychom měli pro příště změnit nebo zlepšit jednu věc, co by to bylo? (Co nevyhovovalo, co chybělo, co ubrat?)",
  },
] as const;

export function defaultFeedbackEmail(): string {
  return `Dobrý den,\n\nděkujeme vám za účast na akci ${EVENT_NAME_TOKEN}.\n\nProsím věnujte dvě minuty vyplnění formuláře zpětné vazby, umožňuje nám to akce stále zlepšovat.\n\n${FEEDBACK_LINK_TOKEN}\n\nS pozdravem\nFakta o klimatu`;
}

export function feedbackSubject(eventName: string): string {
  return `Zpětná vazba k akci ${eventName}`;
}

export const GDPR_TEXT =
  "Odesláním tohoto formuláře beru na vědomí, že mé osobní údaje (jméno, příjmení, e-mail a věková skupina) jsou zpracovávány MŠMT a příjemcem dotace pro účely organizace akce, doložení realizace, monitorování a kontroly projektu spolufinancovaného Evropskou unií v rámci OP JAK. Osobní údaje jsou zpracovávány v souladu s Nařízením (EU) 2016/679 (GDPR).";

// Obecný GDPR text pro akce mimo OP JAK (bez zmínky o MŠMT/dotaci)
export const GDPR_TEXT_GENERIC =
  "Odesláním tohoto formuláře beru na vědomí, že mé osobní údaje (jméno, příjmení, e-mail a věková skupina) zpracovává spolek Fakta o klimatu pro účely organizace této akce. Osobní údaje jsou zpracovávány v souladu s Nařízením (EU) 2016/679 (GDPR).";

export const NEWSLETTER_CONSENT_TEXT =
  "Chci se přihlásit k newsletteru Fakt o klimatu. Dvakrát měsíčně novinky z klimatu a dekarbonizace opřené o vědu a ověřená data – a pozvánky na další akce. Přihlaste si ho a neuniknou vám.";

export const NEWSLETTER_GDPR_TEXT =
  "Zaškrtnutím souhlasu pro newsletter souhlasím se zpracováním osobních údajů jméno, příjmení, emailová adresa pro účely zasílání newsletteru.";

// GDPR text na prezenční listině (s úvodní hvězdičkou)
export const ATTENDANCE_GDPR_TEXT =
  "Beru na vědomí, že mé osobní údaje uvedené v této prezenční listině jsou zpracovávány MŠMT a příjemcem dotace výhradně pro účely doložení realizace, monitorování a kontroly projektu spolufinancovaného Evropskou unií. Osobní údaje jsou zpracovávány v souladu s Nařízením (EU) 2016/679 (GDPR)";

// Výchozí texty automatických e-mailů. Používají zástupný text {nazev_akce},
// který se při odeslání nahradí skutečným názvem akce (viz applyEmailTokens).
export function defaultConfirmationEmail(): string {
  return `Děkujeme za vaše přihlášení na akci ${EVENT_NAME_TOKEN}. Podrobné informace o přístupu na akci zašleme několik dní před začátkem.

Pokud se nebudete moci zúčastnit, dejte nám prosím co nejdříve vědět – odhlásit se můžete jedním kliknutím na odkaz na konci tohoto e-mailu, ať můžeme uvolnit místo náhradníkům.

V případě dotazů nám napište na ${CONTACT_EMAIL}.

Děkujeme
Fakta o klimatu`;
}

export function defaultSubstituteEmail(): string {
  return `Děkujeme za vaše přihlášení na akci ${EVENT_NAME_TOKEN}. Kapacita akce je momentálně naplněná, evidujeme vás proto jako náhradníka/náhradnici. Pokud se místo uvolní, ozveme se vám s informacemi o přístupu.

Pokud byste o účast přestali mít zájem, odhlaste se prosím odkazem na konci tohoto e-mailu.

V případě dotazů nám napište na ${CONTACT_EMAIL}.

Děkujeme
Fakta o klimatu`;
}

// Nahradí zástupné texty v e-mailu skutečnými hodnotami akce
export function applyEmailTokens(text: string, eventName: string): string {
  return text.split(EVENT_NAME_TOKEN).join(eventName);
}

export function confirmationSubject(eventName: string): string {
  return `Potvrzení přihlášky na akci ${eventName}`;
}

export function substituteSubject(eventName: string): string {
  return `Informace o přihlášce na akci ${eventName} jako náhradník`;
}
