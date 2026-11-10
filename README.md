# AMOS – administrační a přihlašovací systém OP JAK

AMOS je webová aplikace pro příjemce podpory z výzvy **OP JAK 02_24_038,
aktivita 4.1** (osvětové a vzdělávací aktivity). Pokrývá celou cestu od vypsání
akce a přihlašování účastníků přes prezenční listiny a evidenci obsahových
výstupů až po podklady pro Zprávu o realizaci (ZoR): indikátory, specifické
datové položky (SDP) pro ISKP21+ a povinné přílohy vyplněné do oficiálních vzorů.

Systém vznikl v organizaci Fakta o klimatu pro projekt **Dekarbonizujeme Česko:
od kvalitních informací ke kvalitní diskusi** (reg. č.
CZ.02.02.05/00/24_038/0016419) a běží na **https://akce.faktaoklimatu.cz**.
Všechny údaje o organizaci a projektu jsou ve dvou konfiguračních souborech,
takže ho může s malou úpravou nasadit i jiná organizace ze stejné výzvy – viz
[Nasazení pro jinou organizaci](#nasazení-pro-jinou-organizaci).

**Licence:** [Creative Commons CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.cs) –
kód je volně k použití i úpravě, stačí uvést autora (Fakta o klimatu).
Kontakt: michal.berg@faktaoklimatu.cz.

## Základní pojmy

Pro orientaci v systému je dobré znát několik pojmů z pravidel výzvy.

**Základní parametry projektu (ZPP)** jsou závazný seznam výstupů, které projekt
slíbil v žádosti: každý výstup má číslo (např. 4.1.2.3), název, četnost (kolik
běhů proběhne), formu (prezenční / online), rozsah (délku) a téma podaktivity.
V AMOS je tento seznam v `src/config/projekt.ts` (`ZPP_OUTPUTS`) a všechno
ostatní se od něj odvíjí.

**Výstup** je buď *akce* s účastníky (webinář, workshop, kurz, akademie…),
*obsah* bez účastníků (videa, podcast, grafické explainery, web) nebo *komunita*
(online komunita, např. Discord). Výstup může být *série* – jeden běh tvoří
několik dílů (např. podcastová série o 25 dílech). Do indikátoru akcí se série
započítá jednou, až když je celý běh hotový a ručně uzavřený.

**Zpráva o realizaci (ZoR)** se odevzdává za sledovaná období. V konfiguraci
(`ZOR_SCHEDULE`) se zadá začátek projektu, délka období (obvykle 6 měsíců)
a konec projektu; AMOS z toho jednotlivá období dopočítá a nabízí je jako
předvolby. Pokud je první období jinak dlouhé (např. kratší, aby další končila
v únoru a srpnu), zadá se navíc jeho konec.

**Indikátory** jsou čtyři. 510 105 (počet zapojených organizací) se v AMOS jen
zobrazuje s cílovou hodnotou. **510 172** (počet osvětových akcí) počítá
proběhlé akce a uzavřené běhy sérií. **521 005** (produkt – soubor příkladů dobré
praxe) se vykazuje po schválení produktu a AMOS k němu vede pracovní evidenci.
**525 105** (počet osob) počítá každého člověka za celý projekt jen jednou,
v tom období, kdy se poprvé zúčastnil. Kdo přijde na tři akce ve dvou
různých obdobích, je v indikátoru jednou, a to v období své první účasti;
v dalších obdobích už počet nezvyšuje.

**Specifické datové položky (SDP)** RgŠ27–30 se vyplňují v ISKP21+. RgŠ27–29
vycházejí jen z akcí započtených do 510 172 (téma, druh, cílová skupina),
RgŠ30 je kumulativní dosah podle kanálu včetně textu metriky.

## Co systém umí

### Veřejná část

Na úvodní stránce je seznam akcí s otevřenou registrací. Každá akce má vlastní
stránku s formulářem (`/akce/<slug>`). Když je kapacita plná, přihlášený se
automaticky zařadí mezi náhradníky a postoupí, jakmile se někdo odhlásí.
Potvrzovací e-mail obsahuje odkaz na odhlášení jedním kliknutím; u webinářů i
odkaz na YouTube kanál se záznamy. Z formuláře se lze přihlásit k newsletteru
(Ecomail).

Po akci se účastníkům rozesílá krátký dotazník zpětné vazby
(`/zpetna-vazba/<slug>`). Pro promítnutí na akci má každá akce QR kód
(`/akce/<slug>/qr`) a krátký odkaz podle pořadového čísla (`/<číslo>`).

Projekt Fakt o klimatu má navíc registrační formulář online komunity
(`/klimadiscord`): sbírá jméno, e-mail a věkovou kategorii pro vykazování
osob a pak přesměruje na pozvánku na Discord. U jiných organizací tato stránka
neexistuje (vrací 404).

### Administrace

Do administrace (`/admin`) se přihlašuje Google účtem z povolené domény
organizace. Je rozdělená do šesti sekcí.

**Akce** – založení a úprava akce: termín (u vícedenního kurzu či akademie
i datum konce), výstup ZPP a číslo běhu série, kapacita, forma, popis, texty
automatických e-mailů a příznak, zda jde o akci OP JAK (akce mimo projekt se
nepočítají do indikátorů a nemají povinnou publicitu). V detailu akce je
seznam přihlášených se změnou stavu, hromadné přidání účastníků (i bez e-mailu,
z papírové prezenčky), hromadný e-mail, rozeslání zpětné vazby, export CSV
a prezenční listina k tisku ve dvou variantách: předvyplněná jmény
přihlášených, nebo prázdná se sloupcem pro e-mail. U online akcí se docházka
načítá z reportu účastníků videokonference (například ze Zoomu).

**Výstupy** – evidence dílů obsahových výstupů bez účastníků (podcast, videa,
grafické explainery, web). Po vložení odkazu tlačítko *Načíst data* doplní
název, popis, autora, datum a u podcastu a videa i délku a počet zhlédnutí.
Přehled ukazuje délku dílů a kontroluje duplicitní odkazy.

**Indikátory** – všechny čtyři indikátory za zvolené období (přírůstek
i kumulativně) s exportem do CSV.

**Plnění** – stav všech výstupů ZPP oproti plánu s progress bary: kolik běhů
a dílů proběhlo, uzavírání a znovuotevření běhů sérií, počet členů komunity
k datu (ruční snímky i registrace z formuláře) a evidence příkladů dobré praxe
pro indikátor 521 005 (stav, vlastník z týmu, odkazy, připomínky ŘO) s podklady
ke zkopírování.

**SDP** – podklady RgŠ27–30 za zvolené období (výchozí je od začátku projektu
do dneška): přehled, tiskový dokument ke ZoR a CSV.

**Kontrola** – kontrola před odevzdáním ZoR za zvolené období. Upozorní na
nesoulady s ZPP (délka a forma akce), vícedenní akce bez data konce, akce bez
účastníků, nesoulad s počtem podpisů na prezenční listině, chybějící report
docházky u online akcí, chybějící kontakty, rozsah a dosah dílů, hotové
a neuzavřené série, chybějící snímek komunity a osoby evidované dvakrát (např.
s osobním a pracovním e-mailem). Duplicitní osoby lze přímo na stránce
sjednotit na jeden e-mail nebo otevřít příslušnou akci. Odtud se také stahují
povinné přílohy ZoR vyplněné do oficiálních vzorů: **Soupiska k plnění
indikátoru 510 172** a **Přehled účastníků 525 105**.

O nových registracích chodí upozornění do týmového Slacku a e-mailem
administrátorovi.

## Jak AMOS počítá čísla do ZoR

Akce se do indikátoru 510 172 započítá k datu konání, vícedenní akce k datu
konce. Výstup složený z více dílů (nebo obsah a komunita) se započítá až po
ručním uzavření běhu na stránce Plnění, k datu uzavření, které nesmí být
v budoucnu. Akce s vypnutým příznakem OP JAK se nepočítají nikam.

Osoba se pro 525 105 pozná podle e-mailu, a pokud e-mail chybí, podle
normalizovaného jména. Počítá se jednou, k datu první účasti na jakékoli akci
OP JAK; člen komunity registrovaný formulářem k datu registrace. Proto je
důležité před ZoR sjednotit duplicity, které Kontrola najde.

SDP RgŠ27–29 se berou jen z akcí, které už jsou v 510 172. Výstup s více
tématy se počítá pod každým tématem. RgŠ27 obsahuje i odhad počtu zasažených
osob. RgŠ30 sčítá účasti na akcích, dosah obsahu (zhlédnutí, poslechy) a počet
členů komunity podle kanálu a ke každému řádku generuje text metriky.

## Typický postup práce

Během období se zakládají akce a po každé akci se doplní docházka:
u online akce se nahraje report z videokonference, u prezenční se přepíšou
účastníci z prezenční listiny a vyplní počet podpisů. Díly obsahových výstupů
se evidují ve Výstupech hned po zveřejnění. Jakmile je běh série kompletní,
uzavře se na stránce Plnění. Počet členů komunity se zaznamenává aspoň ke konci
každého období.

Před odevzdáním ZoR se na stránce Kontrola zvolí období, opraví se vše, co
kontrola hlásí, a stáhnou se obě přílohy. Čísla indikátorů se přepíšou ze
stránky Indikátory a SDP ze stránky SDP (tiskový dokument odpovídá struktuře
v ISKP21+).

## Co je potřeba mít nebo zřídit

Než se AMOS zprovozní, je potřeba mít připravené následující věci. Většinu
z nich organizace obvykle už má, nově se zakládá hlavně Firebase projekt.

**Povinné:**

- **Google Cloud / Firebase projekt na plánu Blaze** s fakturačním účtem
  a platební kartou. App Hosting běží na Cloud Run, který bezplatný plán Spark
  neumožňuje. Při běžném provozu (desítky až stovky přihlášek měsíčně) se
  náklady drží v bezplatných limitech Cloud Run a Firestore, tedy blízko 0 Kč;
  aktuální stav ukazuje konzole Firebase v sekci *Usage and billing*. Kdo
  projekt zakládá, potřebuje roli Owner, aby mohl nastavit IAM a secrety.
- **GitHub účet a repozitář** (fork AMOS). App Hosting nasazuje aplikaci
  přímo z větve `main` na GitHubu.
- **Doména nebo subdoména** (např. `akce.organizace.cz`) a přístup ke správě
  jejího DNS, kde se nastaví záznamy pro App Hosting a certifikát.
- **Google účty pro přístup do administrace.** Přihlašuje se přes Google
  a přístup se omezuje na doménu organizace v Google Workspace
  (`ADMIN_ALLOWED_DOMAIN`). Místo domény lze vyjmenovat i konkrétní e-mailové
  adresy oddělené čárkou, takže jde použít i běžné Google účty.
- **Odesílací e-mailová schránka** v Google Workspace (např. `akce@…`), ze
  které chodí potvrzení přihlášek, odhlášení, hromadné e-maily a zpětná vazba.
  Schránka musí mít zapnuté dvoufázové ověření, aby k ní šlo vytvořit
  App Password pro SMTP. Workspace má limit zhruba 2000 příjemců denně.
- **E-mail pro notifikace** (`ADMIN_NOTIFY_EMAIL`), kam chodí upozornění na
  každou novou přihlášku, a kontaktní e-mail uváděný na webu.
- **Stránka se zásadami ochrany osobních údajů** (GDPR) na webu organizace;
  odkazuje se na ni z formulářů. Organizace je správcem osobních údajů
  účastníků a měla by mít tento účel zpracování ve svých zásadách.
- **Loga organizace** (plné a zmenšené, PNG s průhledným pozadím).
- **Dokumenty projektu** – žádost, rozhodnutí a Základní parametry projektu,
  podle kterých se vyplní konfigurace výstupů, indikátorů a harmonogramu ZoR.

**Nepovinné, aplikace funguje i bez nich:**

- **Zoom** (nebo jiná videokonference) pro online akce. Docházka se načítá
  z CSV reportu účastníků ze Zoomu (*Attendee Report*); u jiné platformy je
  potřeba report převést, případně doplnit parser v `src/lib/zoomReport.ts`.
- **Ecomail** účet a seznam kontaktů pro newsletter (přihlášení z formulářů).
- **Slack** workspace s Incoming Webhookem do kanálu pro notifikace.
- **YouTube kanál** se záznamy webinářů, na který odkazuje potvrzovací e-mail.
- **Discord server** nebo jiná komunita, pokud projekt má výstup komunity
  s registračním formulářem.

**Pro toho, kdo nasazuje:** počítač s Node.js 20, git a Firebase CLI
(`npm i -g firebase-tools`).

## Nasazení pro jinou organizaci

AMOS je připravený pro organizace ve **stejné výzvě OP JAK 02_24_038, aktivitě
4.1**. Pravidla indikátorů, číselníky SDP RgŠ27–30 a vzory příloh ZoR jsou dané
výzvou a zůstávají v kódu. Vše, co je specifické pro organizaci a projekt, je
ve dvou konfiguračních souborech. Jiná výzva nebo aktivita (jiné indikátory,
SDP nebo vzory) vyžaduje úpravy kódu.

Nejdřív si připravte vše ze seznamu v oddílu
[Co je potřeba mít nebo zřídit](#co-je-potřeba-mít-nebo-zřídit). Doporučený
postup je pak udělat fork repozitáře a konfiguraci vyplnit podle vlastní
žádosti o podporu a rozhodnutí. Dobře to jde i s Claude Code: stačí mu předat
dokumenty projektu (žádost, ZPP, rozhodnutí) a požádat o vyplnění obou souborů.

### 1. Konfigurace organizace a projektu

**`src/config/organizace.ts`** obsahuje název organizace a právnické osoby
(příjemce), správce osobních údajů, web a GDPR stránku, adresu AMOS, doménu
pro přihlášení do administrace, kontaktní a notifikační e-mail, odkaz na
zdrojový kód, loga, YouTube kanál se záznamy a texty, ve kterých se organizace
jmenuje (titulky, podpis e-mailů, otázka zpětné vazby, souhlas s newsletterem).

**`src/config/projekt.ts`** obsahuje název a registrační číslo projektu,
publicitu, výstupy podle ZPP (číslo, název, četnost, počet dílů v běhu, rozsah,
forma, metody, vícedenní akce, téma podaktivity, varianty SDP včetně textů
„Jiné“, nápovědy formuláře dílů), indikátory s cílovými hodnotami, číslo klíčové
aktivity a texty témat pro Soupisku, harmonogram sledovaných období ZoR
(začátek a konec projektu, délka období v měsících, případně odlišný konec
prvního období) a nabídku zdrojů dosahu. U výstupu komunity vynechte `communitySignup`, pokud
nechcete registrační formulář jako `/klimadiscord`.

Loga patří do `public/` pod názvy uvedenými v `ORGANIZATION.logo` a `logoIcon`.

Při buildu i startu se konfigurace automaticky kontroluje
(`src/config/validate.ts`): unikátní id a čísla výstupů, součet četností proti
cílové hodnotě indikátoru akcí, texty u variant „Jiné“, témata podaktivit,
harmonogram ZoR, URL a nastavení registrace komunity. Chyba zastaví build se
seznamem problémů, takže se nemůže projevit až chybnými čísly v ZoR.

### 2. Firebase projekt

1. V [konzoli Firebase](https://console.firebase.google.com) založte projekt
   a přepněte ho na plán **Blaze**.
2. **Firestore Database** – vytvořte databázi v production mode (region
   v EU, např. `europe-west4`). Pravidla v `firestore.rules` zakazují veškerý
   přímý přístup z prohlížeče; nasaďte je příkazem
   `firebase deploy --only firestore:rules` (Firebase CLI:
   `npm i -g firebase-tools`, pak `firebase login` a `firebase use <projekt>`).
3. **Authentication** – zapněte poskytovatele **Google**. Do *Authorized
   domains* přidejte každou doménu, ze které se bude do administrace
   přihlašovat (vlastní doménu i výchozí `…hosted.app`), jinak přihlášení skončí
   chybou `auth/unauthorized-domain`.
4. **Web aplikace** – v *Project settings → Your apps* přidejte web aplikaci;
   její konfigurace (`apiKey`, `authDomain`, …) se vyplní do proměnných
   `NEXT_PUBLIC_FIREBASE_*`.
5. **App Hosting** – *Create backend*, propojte GitHub repozitář (fork), root
   `/`, live branch `main`. Od té chvíle se aplikace nasazuje sama při každém
   pushi do `main`.
6. **IAM** – service account App Hostingu (`firebase-app-hosting-compute@…`)
   potřebuje role *Cloud Datastore User* a *Firebase Authentication Admin*.
7. **Doména** – v App Hosting → *Domains* přidejte vlastní doménu a v DNS
   nastavte záznamy z průvodce (A záznam na IP App Hostingu, TXT a CNAME pro
   certifikát).

### 3. Proměnné prostředí a tajné hodnoty

V `apphosting.yaml` přepište necitlivé hodnoty: `NEXT_PUBLIC_BASE_URL`,
`NEXT_PUBLIC_FIREBASE_*` z kroku 4, `ADMIN_ALLOWED_DOMAIN`, `ADMIN_NOTIFY_EMAIL`,
`EMAIL_TEST_RECIPIENTS`, SMTP uživatele a odesílatele a `ECOMAIL_LIST_ID`.
Tajné hodnoty se ukládají do Secret Manageru a backend k nim musí dostat
přístup:

```bash
printf '%s' 'HODNOTA' | firebase apphosting:secrets:set SMTP_PASS --data-file - --force
#  … stejně pro ECOMAIL_API_KEY a SLACK_WEBHOOK_URL
firebase apphosting:secrets:grantaccess SMTP_PASS,ECOMAIL_API_KEY,SLACK_WEBHOOK_URL \
  --backend <název-backendu>
```

`SMTP_PASS` je **App Password** odesílacího účtu Google Workspace (SMTP
`smtp.gmail.com`, port 465). `ECOMAIL_API_KEY` a `ECOMAIL_LIST_ID` jsou z
Ecomailu, `SLACK_WEBHOOK_URL` je Incoming Webhook do kanálu pro notifikace.

V `deploy.sh` přepište název Firebase projektu. Skript obaluje nastavení
secretů (`./deploy.sh secrets`), nasazení pravidel (`./deploy.sh rules`)
a push (`./deploy.sh push`).

### 4. První nasazení a ověření

Po pushi do `main` se spustí build. Pokud se po přidání secretů build nespustí,
lze rollout vynutit:

```bash
firebase apphosting:rollouts:create <název-backendu> --git-branch main --force
```

Prázdný commit App Hosting přeskočí („skipped based on rollout triggers“), proto
se pro vynucení používá `rollouts:create`. Při souběhu buildů může API vrátit
HTTP 409 „unable to queue“; stačí počkat na dokončení předchozího buildu.

Po nasazení se přihlaste do `/admin` a tlačítkem *Otestovat odesílání* ověřte
e-maily. Pak založte zkušební akci, přihlaste se na ni a podívejte se na
Plnění, Indikátory a Kontrolu.

### Na co dát pozor

**Id výstupů** (`id` v `ZPP_OUTPUTS`) se ukládají do databáze u akcí a dílů. Po
zahájení evidence je neměňte, jen přidávejte nové.

**Načítání metadat dílů** z odkazu má kromě YouTube a obecného webu parsery
pro weby Fakt o klimatu (`metadata.parser` u výstupu). Pro web jiné organizace
se použije obecné načtení (název a popis), případně je potřeba doplnit parser
do `src/lib/outputMetadata.ts`.

**Vzory příloh ZoR** (`src/templates/zor/`) jsou vzory výzvy 02_24_038. Pokud
ŘO vydá novou verzi, nahraďte soubory a ověřte mapování sloupců
v `src/lib/zorPrilohy.ts`.

## Lokální vývoj

Je potřeba Node.js 20 a přístup k Firebase projektu (lokální vývoj pracuje
s ostrou nebo testovací Firestore databází daného projektu).

```bash
npm install
cp .env.local.example .env.local   # a vyplnit hodnoty
npm run dev
```

Aplikace běží na http://localhost:3000. V `.env.local` jsou navíc proti
produkci potřeba `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`
a `FIREBASE_PRIVATE_KEY` ze service account JSON (*Project settings → Service
accounts → Generate new private key*); `FIREBASE_PRIVATE_KEY` se vkládá
v uvozovkách i s `\n`. V produkci se nepoužívají, App Hosting běží na
Application Default Credentials. Kontrolu typů a build ověří `npm run build`.

## Provoz u Fakt o klimatu

Projekt **`cz-fakta-o-klimatu-akce`**, backend **`prihlasovaci-system`** (region
`europe-west4`), doména `akce.faktaoklimatu.cz`. Deploy běží automaticky při
pushi do `main`. Odkaz na pozvánku na Discord pro `/klimadiscord` se doplňuje
do `communitySignup.inviteUrl` v `src/config/projekt.ts`.

## Tech stack

Next.js 14 (App Router, TypeScript, server actions) se SSR na Firebase App
Hosting (Cloud Run), databáze Firestore přes Admin SDK, přihlášení do
administrace přes Firebase Auth (Google, omezeno na doménu), Tailwind CSS,
e-maily přes Nodemailer a Google Workspace SMTP, Ecomail API a Slack webhook,
validace vstupů zod. Prezenční listina je HTML stránka optimalizovaná pro tisk
(bez server-side PDF), přílohy ZoR se generují úpravou oficiálních xlsx vzorů
knihovnou JSZip.

## Bezpečnost

Session cookie je `httpOnly`/`secure`/`sameSite=lax`, ověřuje se přes Admin SDK
(`verifySessionCookie` s `checkRevoked`) a přístup je omezen na
`ADMIN_ALLOWED_DOMAIN`. Firestore pravidla jsou deny-all a veškerý přístup jde
přes server. Veřejné formuláře (přihláška, zpětná vazba, registrace komunity)
mají honeypot pole a rate limit podle IP (`src/lib/rateLimit.ts`). CSV exporty
jsou ošetřené proti formula injection, vstupy se validují s maximálními délkami
a `descriptionHtml` se renderuje jako text. Volitelně lze ve Firestore konzoli
nastavit TTL politiku na kolekci `rateLimits` (pole `expireAt`).

## Datový model

- `events/{id}` – akce: výstup ZPP (`eventType`), číslo běhu série
  (`seriesRun`), datum a u vícedenních akcí `endDate`, kapacita,
  `participantCount` (udržováno transakcí), `isOpjak`, počet podpisů na
  prezenční listině (`signedCount`), texty e-mailů, interní `recordingUrl`.
- `registrations/{id}` – přihlášky napříč akcemi: `eventId`, jméno, e-mail,
  `ageCategory` (1 = 15–29, 2 = 30–64, 3 = 65+), `status`, `utm`,
  `cancelToken`. E-mail může být prázdný u účastníků z papírové prezenčky;
  indikátory je pak rozliší podle jména a hromadné e-maily je přeskočí.
- `outputItems/{id}` – díly obsahových výstupů: `seriesType`, název, popis,
  odkaz, autor, datum, `durationMinutes`, `reach`.
- `seriesRuns/{outputId__run}` – ručně uzavřené běhy sérií s datem uzavření.
- `communitySnapshots/{id}` – počet členů komunity k datu.
- `communityMembers/{id}` – členové komunity z registračního formuláře.
- `goodPractices/{outputId}` – evidence příkladů dobré praxe.
- `feedback/{id}` – odpovědi z dotazníku zpětné vazby.
- `counters/events` – čítač pořadových čísel akcí pro krátké odkazy.
- `rateLimits/{bucket:ip}` – čítač rate limitu.

Status účastník / náhradník se určuje atomicky ve Firestore transakci
(`participantCount` proti `capacity`).

## Struktura

```
src/
  config/
    organizace.ts                  # údaje o organizaci
    projekt.ts                     # výstupy ZPP, indikátory, harmonogram ZoR
    validate.ts                    # kontrola konfigurace při buildu
  app/
    page.tsx                       # veřejný rozcestník akcí
    akce/[slug]/                   # stránka akce, formulář, OG obrázek, QR kód
    [code]/                        # krátký odkaz /<číslo> na zpětnou vazbu
    zrusit/[token]/                # odhlášení přes cancel token
    zpetna-vazba/[slug]/           # dotazník zpětné vazby
    klimadiscord/                  # registrace do komunity (jen Fakta o klimatu)
    admin/login/                   # přihlášení Google účtem
    admin/(dashboard)/             # chráněná administrace
      actions.ts                   # server actions
      akce/                        # akce, prezenční listina, docházka, e-maily
      vystupy/                     # díly obsahových výstupů
      indikatory/                  # indikátory za období + CSV
      plneni/                      # plnění ZPP, běhy sérií, komunita, dobrá praxe
      sdp/                         # SDP RgŠ27–30 (přehled, dokument, CSV)
      kontrola/                    # kontrola před ZoR, oprava duplicit
      zor/                         # generování příloh ZoR (xlsx)
    api/auth/session/              # session cookie
  components/                      # Header, publicita, formuláře, výběr období
  lib/
    zpp.ts                         # pomocné funkce nad konfigurací, období ZoR
    reporting.ts, reportingData.ts # indikátory, osoby, plnění
    sdp.ts                         # SDP
    checks.ts                      # kontroly před ZoR
    zorPrilohy.ts                  # vyplnění vzorů příloh
    outputMetadata.ts              # načítání metadat dílů z odkazu
    zoomReport.ts                  # import reportu docházky
    …                              # Firestore, e-mail, Ecomail, Slack, auth
  templates/zor/                   # oficiální vzory příloh ZoR (xlsx)
public/                            # loga, fonty pro OG obrázky
```

## Poznámky

Při větších objemech e-mailů, než dovoluje limit Workspace SMTP, je vhodné
použít SMTP relay nebo transakční e-maily přes Ecomail.
Uživatelsky viditelné změny se zapisují do `CHANGELOG.md`.
