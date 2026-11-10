// Konfigurace organizace, která AMOS provozuje: název, logo, kontakty, adresy
// a texty, ve kterých se organizace jmenuje. Při nasazení pro jinou organizaci
// se mění tento soubor, src/config/projekt.ts, loga v public/ a proměnné
// prostředí (.env.local.example). Postup viz README, oddíl „Nasazení pro jinou
// organizaci".

export const ORGANIZATION = {
  // Název pro titulky, podpisy e-mailů a texty („Akce …").
  name: "Fakta o klimatu",
  // Právnická osoba – příjemce dotace (titulní list příloh ZoR).
  legalName: "Otevřená data o klimatu, z.ú.",
  // Správce osobních údajů u akcí mimo projekt (GDPR text formuláře).
  gdprController: "spolek Fakta o klimatu",
  website: "https://faktaoklimatu.cz",
  gdprPolicyUrl: "https://faktaoklimatu.cz/gdpr",

  // Veřejná adresa AMOS – použije se, když chybí NEXT_PUBLIC_BASE_URL.
  baseUrl: "https://akce.faktaoklimatu.cz",
  // Doména účtů, které se smí přihlásit do administrace (když chybí ADMIN_ALLOWED_DOMAIN).
  adminAllowedDomain: "faktaoklimatu.cz",
  // Kontakt pro účastníky (e-maily, úvodní stránka).
  contactEmail: "michal.berg@faktaoklimatu.cz",
  // Kam chodí upozornění na nové přihlášky (když chybí ADMIN_NOTIFY_EMAIL).
  adminNotifyEmail: "michal.berg@faktaoklimatu.cz",
  // Odkaz na zdrojový kód na úvodní stránce (null = nezobrazovat).
  sourceCodeUrl: "https://github.com/faktaoklimatu/prihlasovaci-system" as string | null,

  // Loga v adresáři public/ (plné logo do hlavičky a dokumentů, ikona pro QR
  // kód a jako ikona webu v prohlížeči).
  logo: { src: "/logo-fakta.png", file: "logo-fakta.png", alt: "Fakta o klimatu" },
  logoIcon: { src: "/logo-icon.png", alt: "Fakta o klimatu" },

  // Barvy vizuálního stylu – web (Tailwind), náhledový obrázek akce a e-maily.
  colors: {
    ink: "#343A40", // hlavní text
    muted: "#6C757D", // sekundární text
    accent: "#0077B6", // nadpisy, tlačítka, odkazy
    dark: "#003049", // tmavé plochy
    surface: "#E8F4F5", // světlé pozadí
  },

  // Kanál se záznamy webinářů – zmínka v potvrzovacím e-mailu (null = bez zmínky).
  webinarRecordingsUrl: "https://www.youtube.com/@faktaoklimatu/videos" as string | null,

  // Texty, ve kterých se organizace jmenuje.
  texts: {
    siteTitle: "Akce – Fakta o klimatu",
    siteDescription: "Přihlašování na akce Fakta o klimatu v rámci projektu OP JAK.",
    homeHeading: "Akce Fakta o klimatu",
    emailSignature: "Fakta o klimatu",
    adminLoginHint: "Přihlaste se firemním účtem Fakta o klimatu.",
    feedbackRecommendQuestion:
      "Doporučil/a byste tento seminář (nebo další obdobně koncipované akce od Fakta o klimatu) svým kontaktům, kolegům či známým?",
    // Věta před odkazem webinarRecordingsUrl v potvrzovacím e-mailu webináře.
    webinarRecordings: "Záznam webináře bude po jeho skončení k dispozici na našem YouTube kanálu:",
    // Souhlas s newsletterem v přihlášce (newsletter se posílá přes Ecomail).
    newsletterConsent:
      "Chci se přihlásit k newsletteru Fakt o klimatu. Dvakrát měsíčně novinky z klimatu a dekarbonizace opřené o vědu a ověřená data – a pozvánky na další akce. Přihlaste si ho a neuniknou vám.",
  },
} as const;

// Veřejná adresa AMOS (bez lomítka na konci).
export function baseUrl(): string {
  return (process.env.NEXT_PUBLIC_BASE_URL ?? ORGANIZATION.baseUrl).replace(/\/+$/, "");
}
