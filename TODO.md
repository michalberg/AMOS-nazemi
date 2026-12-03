# AMOS pro NaZemi – otevřené úkoly

Instance AMOS pro projekt NaZemi, z. s. **Transformací k udržitelnosti**
(CZ.02.02.05/00/24_038/0016531, aktivita 4.2). Vychází z AMOS od Fakt o klimatu
(https://github.com/faktaoklimatu/prihlasovaci-system, licence CC BY 4.0).

Soubor eviduje, co je potřeba ověřit, doplnit nebo přepnout, než se instance
předá NaZemi. Je oddělený od README, aby změny README šly přebírat z repozitáře
Fakt o klimatu bez konfliktů. Hotové položky se odškrtnou, nebo smažou, pokud
už nejsou zajímavé.

## Ověřit s NaZemi

- [ ] **Konec 1. sledovaného období ZoR.** Není v žádosti, ZPP ani Rozhodnutí,
  je v harmonogramu zpráv o realizaci v ISKP21+. Doplnit `firstPeriodEnd`
  v `ZOR_SCHEDULE` (`src/config/projekt.ts`). Zatím se počítá po 6 měsících od
  1. 6. 2026, takže 1. období končí 30. 11. 2026.
- [ ] **RgŠ28 u kampaně na sociálních sítích (4.2.1.3).** Žádost uvádí
  „Profily na sociálních sítích“ i „Webové kampaně, kvízy, ankety“, ale
  bez přiřazení k výstupům. Zatím je nastavena varianta Profily.
- [ ] **RgŠ30 u kampaně (4.2.1.3).** V žádosti jsou Facebook i Instagram,
  AMOS umožňuje jeden kanál na výstup. Zatím je nastaven Instagram.
- [ ] **RgŠ28 u ostatních výstupů.** Ani ty nemá žádost přiřazené k výstupům,
  zvolil jsem nejbližší variantu ze seznamu v žádosti:
  - přednášky a semináře (4.2.1.1): Workshopy,
  - aktivizační exkurze (4.2.3.2): Workshopy,
  - pobyty venku (4.2.4.1): Workshopy,
  - participativní setkání (4.2.4.2): Diskuzní fóra,
  - populárně naučné texty (4.2.1.4): Weby, webové záložky,
  - metodika (4.2.0.1): Sdílení dobré praxe.
- [ ] **Výchozí věková skupina (RgŠ29)** u jednotlivých výstupů. Volena podle
  Podrobného popisu; u akce ji admin může změnit.
- [ ] **Délka přednášek (4.2.1.1) a participativních setkání (4.2.4.2).**
  Předat NaZemi poznámku v NAZEMI.md (Poznámky pro NaZemi): ŘO kontroluje
  délku každé akce proti ZPP (2 h, resp. 4 h), Podrobný popis počítá
  s kratšími formáty. Rozhodnout, jestli žádat o změnu parametru výstupu.
- [ ] **Metodika GreenComp (4.2.0.1).** ZPP ji vede v tabulce Výstupy aktivity 4
  a započítává do 510 172 (190 + 1 = 191). Číslo výstupu `4.2.0.1` jsem zvolil
  sám, v ZPP je jen „4.2“. Ověřit, jak ji vykazovat.
- [ ] **Kampaň na sociálních sítích (4.2.1.3): co je jeden příspěvek.**
  ZPP uvádí jen „2 profily na sociálních sítích, 50 příspěvků“, nikde není
  dané, jestli se stejný příspěvek na Facebooku i Instagramu počítá jednou,
  nebo dvakrát. Rozhodnout s NaZemi. Pokud jednou: díl má v AMOS jen jedno
  pole pro URL, druhá adresa by šla do popisu, nebo by se doplnilo druhé pole.
  Pokud dvakrát: dva díly, každý s vlastní URL a dosahem. Také ověřit, jestli
  se počítají příspěvky z vlastního Instagramu Generace symbiocén.
- [ ] **Webová knihovna (4.2.1.5):** jedna URL = jeden díl, opakovaná
  aktualizace téže stránky se tedy započítá jen jednou. Ověřit, že to
  odpovídá tomu, jak NaZemi počítá 30 stránek.
- [ ] **Rozpad cíle 525 105 (1880 osob)** podle výstupů. Doplněno, kde ho
  dokumenty uvádějí: přednášky 1000, GS 40, AT 40, fórum 80, exkurze 50,
  participativní setkání 500, celkem 1710. U pobytů venku dokumenty uvádějí jen
  10–20 osob na workshop, zbývajících 170 tedy nejspíš připadá na ně.

## Doplnit

- [ ] **Načítání příspěvků z Facebooku a Instagramu** (kampaň 4.2.1.3).
  Bez přihlášení to nejde, teď se díly vyplňují ručně. Kdo vyplňuje AMOS,
  nemusí být správcem stránky NaZemi. Dvě možnosti k rozhodnutí s NaZemi:
  - *Graph API Mety:* správce stránky jednou propojí AMOS s aplikací v Meta
    for Developers (vývojový režim stačí), AMOS si uloží token stránky jako
    secret a data pak načítá kdokoli z administrace, včetně dosahu. Token se
    zneplatní, když správce změní heslo nebo ztratí roli, pak se propojení
    zopakuje. Propojit by měl dlouhodobý správce, ideálně účet organizace.
    Instagram musí být firemní nebo tvůrčí účet propojený se stránkou.
  - *Import CSV z Meta Business Suite:* správce jednou za období stáhne
    export příspěvků s dosahem, nebo dá vyplňujícímu částečný přístup jen ke
    statistikám. AMOS by doplnil hromadný import dílů. Potřeba ukázkový
    export od NaZemi (názvy sloupců se liší podle jazyka).
  Preferovaná varianta: Graph API (nastaví se jednou, pak běží samo).

- [ ] **Stránka projektu na nazemi.cz** – `PROJECT.infoUrl` v `src/config/projekt.ts`
  (zatím úvodní stránka webu).
- [ ] **Ecomail**, pokud ho NaZemi používá pro newsletter: `ECOMAIL_LIST_ID`
  a secret `ECOMAIL_API_KEY`. Bez něj se souhlas s newsletterem na formulářích
  nenabízí.

## Přepnout při předání NaZemi

Teď jsou nastavené vývojové hodnoty Michala Berga (Fakta o klimatu).

- [ ] Doména: `ORGANIZATION.baseUrl` (`src/config/organizace.ts`)
  a `NEXT_PUBLIC_BASE_URL` (`apphosting.yaml`). Adresa je v odkazech v e-mailech
  a v QR kódech, proto ji přepnout před prvními skutečnými přihláškami.
- [ ] Přístup do administrace: `adminAllowedDomain` a `ADMIN_ALLOWED_DOMAIN`
  (doména nazemi.cz, nebo výčet adres).
- [ ] Kontaktní a notifikační e-mail: `contactEmail`, `adminNotifyEmail`,
  `ADMIN_NOTIFY_EMAIL`, `EMAIL_TEST_RECIPIENTS`.
- [ ] Odesílání e-mailů: `SMTP_USER`, `SMTP_FROM` a secret `SMTP_PASS`
  (schránka NaZemi).
- [ ] Firebase projekt: předat NaZemi (Owner + jejich fakturační účet), nebo
  založit nový na jejich účtu a přenést data. Upravit `.firebaserc`
  a `NEXT_PUBLIC_FIREBASE_*` v `apphosting.yaml`.
- [ ] GitHub repozitář převést na účet NaZemi (*Settings → Transfer ownership*)
  a upravit `sourceCodeUrl`.
- [ ] **Testovací data vypnout.** Až NaZemi testovací instanci vyzkouší:
  smazat testovací data tlačítkem v administraci, nastavit
  `DEMO_DATA_ENABLED` v `apphosting.yaml` na `"false"` a nasadit. Pak lze
  odstranit i panel a `src/lib/demoData.ts`, pokud nebude potřeba pro lokální
  vývoj (tam funguje automaticky proti emulátoru).
- [ ] Ochrana osobních údajů: ověřit, že zásady na nazemi.cz pokrývají tento
  účel zpracování (`gdprPolicyUrl`).

## Lokální vývoj

- [x] Lokální prostředí s Firebase emulátory a Mailpitem (`npm run dev:local`,
  popis v NAZEMI.md). Ověřeno: veřejné stránky, přihlášení do administrace
  přes emulátor včetně odmítnutí cizí domény.
- [x] Projít administraci s testovacími daty (3. 12. 2026): akce za všechny
  druhy výstupů, hromadné přidání účastníků, počty podpisů, díly obsahu
  s dosahem; Plnění, Indikátory (510 172, 525 105 s opakovanou účastí), SDP,
  dokument k ZoR, Kontrola ZoR a obě přílohy ZoR odpovídají zadaným datům.
  Nalezeno a opraveno: výchozí věková skupina ve formuláři akce a dílu,
  rozsah obsahových výstupů v soupisce.
- [x] E-maily v Mailpitu: potvrzení přihlášky, upozornění adminovi,
  zkušební e-mail, dotazník zpětné vazby; odkaz na odhlášení i formulář
  zpětné vazby fungují.
- [x] Výchozí potvrzovací e-mail bez věty o zaslání informací o přístupu,
  e-mail náhradníkům bez „informací o přístupu“.
- [ ] Rozhodnout, kde bude Firebase projekt: v organizaci FoK (potřeba role
  Project Creator na složce a Billing Account User na fakturačním účtu od
  správce GCP ve FoK), nebo pod soukromým účtem s vlastní fakturací (snazší
  předání NaZemi). Michal zatím nemá oprávnění zakládat projekty ve FoK.
- [ ] Firebase projekt `amos-nazemi` (plán Blaze, region EU).
- [ ] Firestore `(default)`, nasadit `firestore.rules`.
- [ ] Authentication: zapnout poskytovatele Google (ručně v konzoli),
  autorizované domény.
- [ ] Webová aplikace a `NEXT_PUBLIC_FIREBASE_*` do `apphosting.yaml`;
  přepsat v něm i ostatní hodnoty Fakt o klimatu a `.firebaserc`.
- [ ] App Hosting backend, secrety, první nasazení.
- [ ] Vlastní doména a DNS záznamy.

## Úpravy kódu

- [x] **Automatické započítání obsahových výstupů po kusech.** Obsahový
  výstup s `unitsPerRun: 1` se započítá k datu zveřejnění bez ručního
  uzavírání. Ověřeno se zkušebním zpravodajem na Plnění a SDP.
- [x] Na stránce Podklady pro SDP je hlavní tlačítko Dokument k ZoR,
  CSV je vedlejší.
- [x] Načtení nové akce ze stránky kalendáře NaZemi (tlačítko „Načíst data“
  ve formuláři nové akce). Ověřeno na https://nazemi.cz/kalendar/toulky-prosinec.
- [x] První otázka zpětné vazby obecně „na této akci“ místo „na tomto semináři“.
- [ ] Po dokončení kontroly převzít obecné úpravy do repozitáře Fakt o
  klimatu: lokální vývoj s emulátory a Mailpitem, obecnější otázka zpětné
  vazby, hláška při prázdném načtení dat dílu, zvýraznění aktuální sekce
  v menu administrace (bez barev NaZemi), předvyplnění výchozí věkové
  skupiny podle typu ve formuláři akce i dílu, mírnější upozornění na
  účastníky bez kontaktu, tlačítko s testovacími daty (generuje se
  z konfigurace, funguje pro každou organizaci), výchozí právě skončené období
  ZoR, texty jen k funkcím projektu (`PROJECT_HAS_*`), úvodní věty stránek
  a Nápověda, přejmenování na Online výstupy a díly, popisky formuláře akce,
  načtení obrázku pro sdílení (og:image) ze stránky akce. Nepřebírat: hlášky u Facebooku
  a Instagramu (FoK je nepoužívá), automatické započítání samostatných dílů
  (FoK má obsah jen jako série), vizuál a načítání z kalendáře NaZemi.
- [x] Nápověda a srozumitelnější texty administrace: úvodní věty stránek,
  stránka Nápověda, výchozí právě skončené období, texty jen k funkcím
  projektu, Online výstupy a díly, popisky formuláře akce.
- [ ] **Metrika dosahu u jednotlivých online výstupů** (nápověda u pole
  dosahu, např. otevření zpravodaje, dosah příspěvku, zobrazení stránky).
  Dohodnout s NaZemi, jakou metriku budou vykazovat, pak doplnit do
  konfigurace výstupů.
- [ ] Detail akce rozdělit na části „Před akcí“ a „Po akci“ (později).
- [ ] Načítání akcí z URL: odkazy z kalendáře s parametrem `?site=flowmakers`
  (akce Flowmakers) vracejí bez parametru 404 – ověřit, jestli je NaZemi bude
  do AMOS zadávat.
- [x] Vizuál podle webu NaZemi v administraci i na veřejných stránkách,
  stránka akce s tmavě hnědým úvodním blokem, inverzní favicon administrace,
  menu administrace se zvýrazněnou aktuální sekcí.
- [ ] Komentáře v kódu zmiňují `akce.faktaoklimatu.cz`
  (`src/app/[code]/page.tsx`, `src/app/akce/[slug]/qr/page.tsx`,
  `src/lib/events.ts`). Funkčně nevadí.
