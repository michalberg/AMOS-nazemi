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
- [ ] **Délka přednášek a seminářů (4.2.1.1).** ZPP uvádí 2 hodiny, Podrobný
  popis 60–180 minut. AMOS hlídá minimum 120 minut, tedy podle ZPP.
- [ ] **Metodika GreenComp (4.2.0.1).** ZPP ji vede v tabulce Výstupy aktivity 4
  a započítává do 510 172 (190 + 1 = 191). Číslo výstupu `4.2.0.1` jsem zvolil
  sám, v ZPP je jen „4.2“. Ověřit, jak ji vykazovat.
- [ ] **Generace symbiocén a Akademie transformace: jak dokládat docházku.**
  Běh je v AMOS jedna vícedenní akce od prvního do posledního setkání
  (GS 5 víkendovek čt–ne, AT 2 víkendy a 4 jednodenní setkání, k tomu
  nejméně 3 setkání s mentory). Účastníci se registrují jednou, je jedna
  prezenční listina a jeden počet podpisů. Ověřit, jestli ŘO chce listinu za
  každé setkání nebo den. Pokud ano: buď tisknout prázdnou listinu za každé
  setkání a archivovat mimo AMOS, nebo upravit AMOS (série vícedenních
  setkání s jednou registrací na celý běh, docházka po setkáních). Totéž
  v menším u třídenního Inspiračního fóra. Patří setkání s mentory do
  programu jako akce, nebo se nevykazují?
- [ ] **Délka akcí proti ZPP.** AMOS hlásí chybu u akce kratší než rozsah
  v ZPP. Přednášky a semináře (4.2.1.1): ZPP 2 hodiny, Podrobný popis
  počítá i s přednáškami 60–90 min. Participativní setkání (4.2.4.2): ZPP
  4 hodiny, Podrobný popis „v průměru 4 hodiny“. ŘO porovnává každou akci
  zvlášť, kratší akce tedy hrozí neuznáním. Probrat s NaZemi, případně
  změna parametru výstupu.
- [ ] **Akce na cizích akcích** (přednášky na festivalech a ve školách,
  participativní setkání na festivalech s průměrně 50 lidmi). AMOS to umí:
  akce s uzavřenou registrací (není na úvodní stránce), prázdná prezenční
  listina, hromadné přidání účastníků i bez e-mailu, počet podpisů. Pro
  525 105 je ale potřeba jméno a věková kategorie každého účastníka,
  a AMOS upozorní na chybějící e-maily (RoPD 20.2). Ověřit, že NaZemi s tím
  na festivalech počítá.
- [ ] **Kampaň na sociálních sítích (4.2.1.3)** běží na dvou profilech
  NaZemi a Generace symbiocén má vlastní Instagram. Ověřit, jestli příspěvky
  z účtu GS patří do 50 příspěvků. Stejný příspěvek na Facebooku
  i Instagramu se zadává jednou, s dosahem za obě sítě.
- [ ] **Zpravodaje (4.2.1.2)** potřebují URL: odkaz na webovou verzi
  z Ecomailu nebo Mailchimpu.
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
- [ ] Ochrana osobních údajů: ověřit, že zásady na nazemi.cz pokrývají tento
  účel zpracování (`gdprPolicyUrl`).

## Lokální vývoj

- [x] Lokální prostředí s Firebase emulátory a Mailpitem (`npm run dev:local`,
  popis v NAZEMI.md). Ověřeno: veřejné stránky, přihlášení do administrace
  přes emulátor včetně odmítnutí cizí domény.
- [ ] Projít administraci s testovacími daty: založit akce pro jednotlivé
  výstupy, přihlášky, prezenční listiny, díly obsahových výstupů, Plnění,
  Indikátory, SDP a přílohy ZoR.
- [ ] Ověřit e-maily v Mailpitu (potvrzení, odhlášení, zpětná vazba,
  tlačítko Otestovat odesílání).

## Infrastruktura (až po doladění lokálně)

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
- [ ] Nabídnout úpravy kódu z NAZEMI.md do repozitáře Fakt o klimatu
  (emulátory, načítání akcí z URL, text otázky zpětné vazby, zvýrazněné
  odkazy, automatické započítání samostatných dílů obsahu).
- [ ] Načítání akcí z URL: odkazy z kalendáře s parametrem `?site=flowmakers`
  (akce Flowmakers) vracejí bez parametru 404 – ověřit, jestli je NaZemi bude
  do AMOS zadávat.
- [x] Vizuál podle webu NaZemi v administraci i na veřejných stránkách,
  stránka akce s tmavě hnědým úvodním blokem, inverzní favicon administrace,
  menu administrace se zvýrazněnou aktuální sekcí.
- [ ] Komentáře v kódu zmiňují `akce.faktaoklimatu.cz`
  (`src/app/[code]/page.tsx`, `src/app/akce/[slug]/qr/page.tsx`,
  `src/lib/events.ts`). Funkčně nevadí.
