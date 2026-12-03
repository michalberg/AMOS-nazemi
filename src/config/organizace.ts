// Konfigurace organizace, která AMOS provozuje: název, logo, kontakty, adresy
// a texty, ve kterých se organizace jmenuje. Při nasazení pro jinou organizaci
// se mění tento soubor, src/config/projekt.ts, loga v public/ a proměnné
// prostředí (.env.local.example). Postup viz README, oddíl „Nasazení pro jinou
// organizaci".

export const ORGANIZATION = {
  // Název pro titulky, podpisy e-mailů a texty („Akce …").
  name: "NaZemi",
  // Právnická osoba – příjemce dotace (titulní list příloh ZoR).
  legalName: "NaZemi, z. s.",
  // Správce osobních údajů u akcí mimo projekt (GDPR text formuláře).
  gdprController: "NaZemi, z. s.",
  website: "https://nazemi.cz",
  gdprPolicyUrl: "https://nazemi.cz/ochrana-osobnich-udaju",

  // Veřejná adresa AMOS – použije se, když chybí NEXT_PUBLIC_BASE_URL.
  // VÝVOJ: dočasná adresa, ostrá se nastaví v apphosting.yaml (NEXT_PUBLIC_BASE_URL).
  baseUrl: "https://amos-nazemi.example.org",
  // Doména účtů, které se smí přihlásit do administrace (když chybí ADMIN_ALLOWED_DOMAIN).
  // VÝVOJ: zatím Fakta o klimatu, při předání přepnout na nazemi.cz.
  adminAllowedDomain: "faktaoklimatu.cz",
  // Kontakt pro účastníky (e-maily, úvodní stránka).
  // VÝVOJ: dočasný kontakt, při předání přepnout na adresu NaZemi.
  contactEmail: "michal.berg@faktaoklimatu.cz",
  // Kam chodí upozornění na nové přihlášky (když chybí ADMIN_NOTIFY_EMAIL).
  adminNotifyEmail: "michal.berg@faktaoklimatu.cz",
  // Odkaz na zdrojový kód na úvodní stránce (null = nezobrazovat).
  sourceCodeUrl: "https://github.com/michalberg/AMOS-nazemi" as string | null,

  // Loga v adresáři public/ (plné logo do hlavičky a dokumentů, ikona pro QR
  // kód a jako ikona webu v prohlížeči). Převzato z nazemi.cz (logo-nazemi.svg).
  logo: { src: "/logo-nazemi.png", file: "logo-nazemi.png", alt: "NaZemi" },
  logoIcon: { src: "/logo-icon-nazemi.png", alt: "NaZemi" },

  // Barvy vizuálního stylu – web (Tailwind), náhledový obrázek akce a e-maily.
  // Hnědá barva loga NaZemi (#534741) je barva značky pro nadpisy, tlačítka
  // a odkazy. Text je téměř černý a sekundární text tmavě šedý, aby měl
  // dostatečný kontrast (WCAG: text 17:1, sekundární 8:1, hnědá 9:1 na pozadí).
  colors: {
    ink: "#1E1B19", // hlavní text
    muted: "#55504C", // sekundární text
    accent: "#534741", // nadpisy, tlačítka, odkazy (barva loga)
    dark: "#534741", // tmavé plochy
    surface: "#F3FFFF", // světlé pozadí (--color-sky z webu nazemi.cz)
    // Textové odkazy (src/app/globals.css): tmavá varianta zelené z webu
    // NaZemi pro text (kontrast 6,5:1) a původní zelená #90D750 pro podtržení.
    link: "#2F6B0F",
    linkDecoration: "#90D750",
    // Vnitřní plochy uvnitř bílých karet (src/app/globals.css): teplý světlý
    // odstín hnědé, aby se od bílé odlišily (mátová by s bílou splývala).
    panel: "#F2EFEC",
  },


  // Kanál se záznamy webinářů – zmínka v potvrzovacím e-mailu (null = bez zmínky).
  // NaZemi v projektu webináře nemá.
  webinarRecordingsUrl: null as string | null,

  // Texty, ve kterých se organizace jmenuje.
  texts: {
    siteTitle: "Akce – NaZemi",
    siteDescription: "Přihlašování na akce NaZemi v rámci projektu OP JAK Transformací k udržitelnosti.",
    homeHeading: "Akce NaZemi",
    emailSignature: "NaZemi",
    adminLoginHint: "Přihlaste se účtem s oprávněním do administrace.",
    feedbackRecommendQuestion:
      "Doporučil/a byste tuto akci (nebo další obdobně koncipované akce NaZemi) svým kontaktům, kolegům či známým?",
    // Věta před odkazem webinarRecordingsUrl v potvrzovacím e-mailu webináře.
    webinarRecordings: "Záznam bude po skončení k dispozici na:",
    // Souhlas s newsletterem v přihlášce (newsletter se posílá přes Ecomail).
    newsletterConsent: "Chci dostávat newsletter NaZemi s novinkami a pozvánkami na další akce.",
  },
} as const;

// Veřejná adresa AMOS (bez lomítka na konci).
export function baseUrl(): string {
  return (process.env.NEXT_PUBLIC_BASE_URL ?? ORGANIZATION.baseUrl).replace(/\/+$/, "");
}
