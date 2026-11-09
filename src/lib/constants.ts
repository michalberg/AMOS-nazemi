// Texty společné pro výzvu OP JAK 02_24_038 a aplikaci. Údaje o organizaci
// jsou v src/config/organizace.ts, o projektu v src/config/projekt.ts – zde se
// z nich jen skládají texty (tento soubor se při nasazení pro jinou organizaci
// ve stejné výzvě nemění).

import { ORGANIZATION } from "@/config/organizace";
import { PROJECT } from "@/config/projekt";

export const PROJECT_NAME = PROJECT.name;
export const PROJECT_REG_NUMBER = PROJECT.regNumber;
export const PROJECT_INFO_URL = PROJECT.infoUrl;
export const GDPR_POLICY_URL = ORGANIZATION.gdprPolicyUrl;
export const PUBLICITY_IMAGE_URL = PROJECT.publicityImageUrl;
export const PUBLICITY_TEXT = PROJECT.publicityText;
export const CONTACT_EMAIL = ORGANIZATION.contactEmail;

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
    text: ORGANIZATION.texts.feedbackRecommendQuestion,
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
  return `Dobrý den,\n\nděkujeme vám za účast na akci ${EVENT_NAME_TOKEN}.\n\nProsím věnujte dvě minuty vyplnění formuláře zpětné vazby, umožňuje nám to akce stále zlepšovat.\n\n${FEEDBACK_LINK_TOKEN}\n\nS pozdravem\n${ORGANIZATION.texts.emailSignature}`;
}

export function feedbackSubject(eventName: string): string {
  return `Zpětná vazba k akci ${eventName}`;
}

export const GDPR_TEXT =
  "Odesláním tohoto formuláře beru na vědomí, že mé osobní údaje (jméno, příjmení, e-mail a věková skupina) jsou zpracovávány MŠMT a příjemcem dotace pro účely organizace akce, doložení realizace, monitorování a kontroly projektu spolufinancovaného Evropskou unií v rámci OP JAK. Osobní údaje jsou zpracovávány v souladu s Nařízením (EU) 2016/679 (GDPR).";

// Obecný GDPR text pro akce mimo OP JAK (bez zmínky o MŠMT/dotaci)
export const GDPR_TEXT_GENERIC =
  `Odesláním tohoto formuláře beru na vědomí, že mé osobní údaje (jméno, příjmení, e-mail a věková skupina) zpracovává ${ORGANIZATION.gdprController} pro účely organizace této akce. Osobní údaje jsou zpracovávány v souladu s Nařízením (EU) 2016/679 (GDPR).`;

export const NEWSLETTER_CONSENT_TEXT = ORGANIZATION.texts.newsletterConsent;

export const NEWSLETTER_GDPR_TEXT =
  "Zaškrtnutím souhlasu pro newsletter souhlasím se zpracováním osobních údajů jméno, příjmení, emailová adresa pro účely zasílání newsletteru.";

// GDPR text registrace do online komunity (formulář /klimadiscord).
export const COMMUNITY_GDPR_TEXT =
  "Odesláním tohoto formuláře beru na vědomí, že mé osobní údaje (jméno, příjmení, e-mail, věková skupina a případně uživatelské jméno na Discordu) jsou zpracovávány MŠMT a příjemcem dotace pro účely evidence členů komunity, doložení realizace, monitorování, kontroly a evaluace projektu spolufinancovaného Evropskou unií v rámci OP JAK. Osobní údaje jsou zpracovávány v souladu s Nařízením (EU) 2016/679 (GDPR).";

// GDPR text na prezenční listině (s úvodní hvězdičkou)
export const ATTENDANCE_GDPR_TEXT =
  "Beru na vědomí, že mé osobní údaje uvedené v této prezenční listině jsou zpracovávány MŠMT a příjemcem dotace výhradně pro účely doložení realizace, monitorování a kontroly projektu spolufinancovaného Evropskou unií. Osobní údaje jsou zpracovávány v souladu s Nařízením (EU) 2016/679 (GDPR)";

// Doplněk k GDPR textu na prázdné prezenční listině (sloupec e-mail) – kontakt
// slouží k evaluaci aktivit projektu řídicím orgánem (RoPD, bod 20.2).
export const ATTENDANCE_EMAIL_TEXT =
  "E-mail uvádím pro účely případné evaluace aktivit projektu, ke které je příjemce povinen na vyžádání poskytnout MŠMT kontaktní údaje účastníků.";

// Výchozí texty automatických e-mailů. Používají zástupný text {nazev_akce},
// který se při odeslání nahradí skutečným názvem akce (viz applyEmailTokens).
// Kanál se záznamy webinářů – zmínka v potvrzovacím e-mailu u webinářů.
export const WEBINAR_RECORDINGS_URL = ORGANIZATION.webinarRecordingsUrl;

export function defaultConfirmationEmail(isWebinar = false): string {
  const recording = isWebinar && WEBINAR_RECORDINGS_URL
    ? `\n\nZáznam webináře bude po jeho skončení k dispozici na našem YouTube kanálu: ${WEBINAR_RECORDINGS_URL}`
    : "";
  return `Děkujeme za vaše přihlášení na akci ${EVENT_NAME_TOKEN}. Podrobné informace o přístupu na akci zašleme před začátkem akce.${recording}

Pokud se nebudete moci zúčastnit, dejte nám prosím co nejdříve vědět – odhlásit se můžete jedním kliknutím na odkaz na konci tohoto e-mailu, ať můžeme uvolnit místo náhradníkům.

V případě dotazů nám napište na ${CONTACT_EMAIL}.

Děkujeme
${ORGANIZATION.texts.emailSignature}`;
}

export function defaultSubstituteEmail(): string {
  return `Děkujeme za vaše přihlášení na akci ${EVENT_NAME_TOKEN}. Kapacita akce je momentálně naplněná, evidujeme vás proto jako náhradníka/náhradnici. Pokud se místo uvolní, ozveme se vám s informacemi o přístupu.

Pokud byste o účast přestali mít zájem, odhlaste se prosím odkazem na konci tohoto e-mailu.

V případě dotazů nám napište na ${CONTACT_EMAIL}.

Děkujeme
${ORGANIZATION.texts.emailSignature}`;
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
