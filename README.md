# AMOS – administrační a přihlašovací systém OP JAK

> **Instance pro NaZemi, z. s.** (projekt Transformací k udržitelnosti, aktivita 4.2).
> Čím se liší od verze Fakt o klimatu, popisuje [NAZEMI.md](NAZEMI.md), otevřené
> úkoly jsou v [TODO.md](TODO.md). Text níže je původní README Fakt o klimatu.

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
zařadí mezi náhradníky. Jakmile se před akcí uvolní místo (někdo se odhlásí
nebo admin zvýší kapacitu), dostane ho automaticky první náhradník v pořadí
a přijde mu e-mail s potvrzením účasti. U akcí v režimu „pouze náhradníci“
vybírá účastníky admin ručně. Potvrzovací e-mail obsahuje odkaz na odhlášení,
které jde do začátku akce; u webinářů i odkaz na kanál se záznamy. Pokud má
organizace nastavený Ecomail, lze se z formuláře přihlásit k newsletteru.

Po akci se účastníkům rozesílá krátký dotazník zpětné vazby
(`/zpetna-vazba/<slug>`). Pro promítnutí na akci má každá akce QR kód
(`/akce/<slug>/qr`) a krátký odkaz podle pořadového čísla (`/<číslo>`); oba
vedou na dotazník zpětné vazby.

Projekt Fakt o klimatu má navíc registrační formulář online komunity
(`/klimadiscord`): sbírá jméno, e-mail a věkovou kategorii pro vykazování
osob a pak přesměruje na pozvánku na Discord. Stránka existuje, jen pokud má
výstup komunity v konfiguraci `communitySignup`; adresa je pevně
`/klimadiscord`. U jiných organizací vrací 404.

### Administrace

Do administrace (`/admin`) se přihlašuje Google účtem z povolené domény
organizace. Uživatele se nezakládají: kdo se přihlásí účtem z povolené domény
(nebo s vyjmenovanou adresou), má plný přístup. Administrace má šest sekcí
v tomto pořadí: Akce, Výstupy, Indikátory, Plnění, SDP a Kontrola ZoR.

**Akce** – založení a úprava akce: termín (u vícedenního kurzu či akademie
i datum konce), výstup ZPP a číslo běhu série, kapacita, forma, popis, texty
automatických e-mailů a příznak, zda jde o akci OP JAK (akce mimo projekt se
nepočítají do indikátorů a nemají povinnou publicitu). V detailu akce je
seznam přihlášených se změnou stavu, hromadné přidání účastníků (i bez e-mailu,
z papírové prezenčky), hromadný e-mail, rozeslání zpětné vazby, export CSV
a prezenční listina k tisku ve dvou variantách: předvyplněná jmény
přihlášených, nebo prázdná se sloupcem pro e-mail. U online akcí se docházka
načítá z reportu účastníků videokonference (například ze Zoomu). Lidé, kteří
v reportu jsou, ale nebyli přihlášení, se doplní s odhadnutou věkovou kategorií
označenou „neověřeno“; Kontrola ZoR na ně upozorní.

**Výstupy** – evidence dílů obsahových výstupů bez účastníků (podcast, videa,
grafické explainery, web). Po vložení odkazu tlačítko *Načíst data* doplní
název, popis, autora a datum, u videa z YouTube i délku a počet zhlédnutí,
u podcastu délku z RSS (s parserem `2050-podcast`). Přehled ukazuje délku dílů
a kontroluje duplicitní odkazy. Projekt bez obsahových výstupů tuto sekci nemá.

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
a neuzavřené série, chybějící snímek komunity, neověřenou věkovou kategorii
účastníků z reportu docházky, osoby evidované dvakrát (např. s osobním
a pracovním e-mailem) a e-maily použité u více různých jmen. Duplicitní osoby
lze přímo na stránce sjednotit na jeden e-mail nebo otevřít příslušnou akci. Odtud se také stahují
povinné přílohy ZoR vyplněné do oficiálních vzorů: **Soupiska k plnění
indikátoru 510 172** a **Přehled účastníků 525 105**.

O nových registracích chodí upozornění do týmového Slacku a e-mailem
administrátorovi.

## Jak AMOS počítá čísla do ZoR

Akce se do indikátoru 510 172 započítá k datu konání, vícedenní akce k datu
konce (bez vyplněného data konce se nezapočítá). Výstup složený z více dílů (nebo obsah a komunita) se započítá až po
ručním uzavření běhu na stránce Plnění, k datu uzavření, které nesmí být
v budoucnu. Akce s vypnutým příznakem OP JAK se nepočítají nikam.

Osoba se pro 525 105 pozná podle e-mailu a jména, a pokud e-mail chybí, jen
podle normalizovaného jména. Jméno je v klíči i u e-mailu, protože jednu adresu
může sdílet víc lidí (pár, rodina) a každý se pak počítá zvlášť. Osoba se počítá
jednou, k datu první účasti na jakékoli akci OP JAK (u vícedenní akce k datu
konce, stejně jako akce); člen komunity registrovaný formulářem k datu
registrace. Stejný člověk pod dvěma e-maily nebo s různě zapsaným jménem by se
počítal dvakrát, proto je důležité před ZoR projít upozornění v Kontrole.

Konec sledovaného období může být nejpozději dnešek. Přihlášení na akce, které
ještě neproběhly, se tak do čísel nedostanou.

SDP RgŠ27–29 se berou jen z akcí, které už jsou v 510 172. Výstup s více
tématy se počítá pod každým tématem. RgŠ27 obsahuje i odhad počtu zasažených
osob. RgŠ30 se počítá průběžně ze všech akcí a dílů k datu (i z neuzavřených
sérií): sčítá účasti na akcích (s opakováním, ne unikátní osoby), dosah obsahu
(zhlédnutí, poslechy) a počet členů komunity podle kanálu a ke každému řádku
generuje text metriky.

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

## Nasazení pro jinou organizaci

AMOS je připravený pro organizace ve **stejné výzvě OP JAK 02_24_038, aktivitě
4.1**. Pravidla indikátorů, číselníky SDP RgŠ27–30 a vzory příloh ZoR jsou dané
výzvou a zůstávají v kódu. Vše, co je specifické pro organizaci a projekt, je
ve dvou konfiguračních souborech. Jiná výzva nebo aktivita (jiné indikátory,
SDP nebo vzory) vyžaduje úpravy kódu.

### Co je potřeba mít nebo zřídit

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
  adresy oddělené čárkou, takže jde použít i běžné Google účty. Adminem je
  automaticky každý, kdo se takovým účtem přihlásí.
- **Odesílací e-mailová schránka** v Google Workspace (např. `akce@…`), ze
  které chodí potvrzení přihlášek, odhlášení, hromadné e-maily a zpětná vazba.
  Schránka musí mít zapnuté dvoufázové ověření (správce Workspace ho musí
  povolit), aby k ní šlo vytvořit App Password pro SMTP; s Advanced Protection
  App Password nejde. Workspace má limit zhruba 2000 příjemců denně.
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
- **Ecomail** účet a seznam kontaktů pro newsletter. Bez Ecomailu se souhlas
  s newsletterem na formulářích vůbec nenabízí.
- **Slack** workspace s Incoming Webhookem do kanálu pro notifikace.
- **Kanál se záznamy webinářů** (např. YouTube), na který odkazuje potvrzovací
  e-mail.
- **Discord server** nebo jiná komunita, pokud projekt má výstup komunity
  s registračním formulářem.

**Pro toho, kdo nasazuje:** počítač s Node.js 22, git a Firebase CLI
(`npm i -g firebase-tools`). Stejnou verzi Node použije i App Hosting (pole
`engines` v `package.json`).

### Postup

Když je vše připravené, doporučený postup je udělat fork repozitáře
a konfiguraci vyplnit podle vlastní žádosti o podporu a rozhodnutí. Dobře to
jde i s Claude Code: stačí mu předat dokumenty projektu (žádost, ZPP,
rozhodnutí) a požádat o vyplnění obou souborů.

#### 1. Konfigurace organizace a projektu

**`src/config/organizace.ts`** obsahuje název organizace a právnické osoby
(příjemce), správce osobních údajů, web a GDPR stránku, adresu AMOS, doménu
pro přihlášení do administrace, kontaktní a notifikační e-mail, odkaz na
zdrojový kód, loga, barvy vizuálního stylu (web, náhledový obrázek akce,
e-maily), kanál se záznamy webinářů a texty, ve kterých se organizace jmenuje
(titulky, podpis e-mailů, věta o záznamech, otázka zpětné vazby, souhlas
s newsletterem). Správce osobních údajů (`gdprController`) se uvádí jen
u akcí mimo projekt; u akcí OP JAK jsou texty dané výzvou.

**`src/config/projekt.ts`** obsahuje název a registrační číslo projektu,
publicitu, výstupy podle ZPP (číslo, název, četnost, počet dílů v běhu, rozsah,
forma, metody, vícedenní akce, téma podaktivity, varianty SDP včetně textů
„Jiné“, nápovědy formuláře dílů), indikátory s cílovými hodnotami, číslo klíčové
aktivity a texty témat pro Soupisku, harmonogram sledovaných období ZoR
(začátek a konec projektu, délka období v měsících, případně odlišný konec
prvního období) a nabídku zdrojů dosahu. U výstupu komunity vynechte
`communitySignup`, pokud nechcete registrační formulář jako `/klimadiscord`.
Projekt nemusí mít výstupy všech druhů; stačí třeba jen akce.

Loga patří do `public/` pod názvy uvedenými v `ORGANIZATION.logo` a `logoIcon`;
`logoIcon` slouží zároveň jako ikona webu v prohlížeči.

Při buildu i startu se konfigurace automaticky kontroluje
(`src/config/validate.ts`): unikátní id a čísla výstupů, součet četností proti
cílové hodnotě indikátoru akcí, texty u variant „Jiné“, témata podaktivit,
harmonogram ZoR, URL, barvy a nastavení registrace komunity. Kontrola běží při
načtení konfigurace, tedy během `next build` i při startu aplikace. Chyba
zastaví build se seznamem problémů, takže se nemůže projevit až chybnými čísly
v ZoR.

#### 2. Firebase projekt

1. V [konzoli Firebase](https://console.firebase.google.com) založte projekt
   a přepněte ho na plán **Blaze**.
2. **`.firebaserc`** – přepište `projects.default` na ID svého projektu. Teď
   tam je projekt Fakt o klimatu a příkazy Firebase CLI i `deploy.sh` by
   jinak mířily do něj.
3. **Firestore Database** – vytvořte databázi s ID `(default)` v režimu Native
   a production mode (region v EU, např. `europe-west4`); pojmenovanou databázi
   aplikace nenajde. Složené indexy nejsou potřeba. Pravidla v `firestore.rules`
   zakazují veškerý přímý přístup z prohlížeče; nasaďte je příkazem
   `firebase deploy --only firestore:rules` (po `firebase login`).
4. **Authentication** – zapněte poskytovatele **Google** a vyplňte *Project
   support email*. Jiné poskytovatele (heslo apod.) zapínat není potřeba;
   do administrace stejně pustí jen přihlášení přes Google s ověřeným e-mailem.
   Do *Authorized domains* přidejte každou doménu, ze které se bude do
   administrace přihlašovat (vlastní doménu i výchozí `…hosted.app`), jinak
   přihlášení skončí chybou `auth/unauthorized-domain`. Název aplikace, který
   uživatel uvidí v okně přihlášení, jde upravit v Google Cloud → *OAuth
   consent screen*.
5. **Web aplikace** – v *Project settings → Your apps* přidejte web aplikaci;
   její konfigurace (`apiKey`, `authDomain`, …) se vyplní do proměnných
   `NEXT_PUBLIC_FIREBASE_*`.
6. **App Hosting** – *Create backend*, propojte GitHub repozitář (fork), root
   `/`, live branch `main`. Od té chvíle se aplikace nasazuje sama při každém
   pushi do `main`. První build hned po založení backendu selže, protože ještě
   neexistují secrety z části 3 – to je v pořádku, po jejich nastavení se
   rollout spustí znovu (viz část 4).
7. **IAM** – zkontrolujte, že service account App Hostingu
   (`firebase-app-hosting-compute@…`) má role *Cloud Datastore User*
   a *Firebase Authentication Admin* (obvykle je má už od založení).
8. **Doména** – v App Hosting → *Domains* přidejte vlastní doménu a v DNS
   nastavte záznamy z průvodce (A záznam na IP App Hostingu, TXT a CNAME pro
   certifikát).

#### 3. Proměnné prostředí a tajné hodnoty

Všechny hodnoty v `apphosting.yaml` jsou ostré hodnoty Fakt o klimatu
a přepsat je potřeba všechny, jinak budou e-maily a upozornění chodit do Fakt
o klimatu: `NEXT_PUBLIC_BASE_URL`, `NEXT_PUBLIC_FIREBASE_*` z části 2, kroku 5,
`ADMIN_ALLOWED_DOMAIN`, `ADMIN_NOTIFY_EMAIL`, `EMAIL_TEST_RECIPIENTS`
(další příjemci zkušebního e-mailu), `SMTP_USER`, `SMTP_FROM`
a `ECOMAIL_LIST_ID`. `NEXT_PUBLIC_BASE_URL` se zapéká při buildu a používá se
v odkazech v e-mailech, QR kódech a náhledech; dokud nefunguje vlastní doména,
dejte tam adresu `…hosted.app`, nebo doménu připojte před prvními skutečnými
přihláškami.

Tajné hodnoty se ukládají do Secret Manageru a backend k nim musí dostat
přístup. Každý secret uvedený v `apphosting.yaml` musí existovat, jinak build
selže. Pokud Ecomail nebo Slack nepoužíváte, smažte z `apphosting.yaml` řádky
`ECOMAIL_API_KEY`, `ECOMAIL_LIST_ID` a `SLACK_WEBHOOK_URL` a v příkazu
`grantaccess` je vynechte:

```bash
printf '%s' 'HODNOTA' | firebase apphosting:secrets:set SMTP_PASS --data-file - --force
#  … stejně pro ECOMAIL_API_KEY a SLACK_WEBHOOK_URL
firebase apphosting:secrets:grantaccess SMTP_PASS,ECOMAIL_API_KEY,SLACK_WEBHOOK_URL \
  --backend <název-backendu>
```

`SMTP_PASS` je **App Password** odesílacího účtu Google Workspace (16 znaků
bez mezer; SMTP `smtp.gmail.com`, port 465, případně 587 se STARTTLS).
`SMTP_FROM` musí být adresa `SMTP_USER` nebo její alias nastavený v Gmailu
(*Odesílat poštu jako*), jinak Gmail odesílatele přepíše. `ECOMAIL_API_KEY`
a `ECOMAIL_LIST_ID` jsou z Ecomailu, `SLACK_WEBHOOK_URL` je Incoming Webhook
do kanálu pro notifikace.

Pomocný skript `deploy.sh` bere Firebase projekt z `.firebaserc` a obaluje
nastavení secretů (`./deploy.sh secrets`), nasazení pravidel
(`./deploy.sh rules`) a push (`./deploy.sh push`).

#### 4. První nasazení a ověření

Po pushi do `main` se spustí build. Pokud se po přidání secretů build nespustí,
lze rollout vynutit:

```bash
firebase apphosting:rollouts:create <název-backendu> --git-branch main --force
```

Prázdný commit App Hosting přeskočí („skipped based on rollout triggers“), proto
se pro vynucení používá `rollouts:create`. Při souběhu buildů může API vrátit
HTTP 409 „unable to queue“; stačí počkat na dokončení předchozího buildu.

Po nasazení se přihlaste do `/admin`, založte zkušební akci a v jejím detailu
ověřte e-maily tlačítkem *Otestovat odesílání* (zkušební e-mail jde
přihlášenému adminovi a na adresy z `EMAIL_TEST_RECIPIENTS`). Pak se na akci
přihlaste z veřejné stránky a podívejte se na Plnění, Indikátory a Kontrolu.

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

Je potřeba Node.js 22 a přístup k Firebase projektu (lokální vývoj pracuje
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
v uvozovkách i s `\n`. Místo nich jde nastavit `GOOGLE_APPLICATION_CREDENTIALS`
s cestou k JSON souboru. V produkci se nepoužívají, App Hosting běží na
Application Default Credentials. Lint spustí `npm run lint`, kontrolu typů
a build `npm run build`.

## Provoz u Fakt o klimatu

Projekt **`cz-fakta-o-klimatu-akce`**, backend **`prihlasovaci-system`** (region
`europe-west4`), doména `akce.faktaoklimatu.cz`. Deploy běží automaticky při
pushi do `main`. Odkaz na pozvánku na Discord pro `/klimadiscord` je potřeba
doplnit do `communitySignup.inviteUrl` v `src/config/projekt.ts`; zatím je
`null` a formulář pak jen potvrdí registraci bez přesměrování.

## Tech stack

Next.js 14 (App Router, TypeScript, server actions) se SSR na Firebase App
Hosting (Cloud Run), databáze Firestore přes Admin SDK, přihlášení do
administrace přes Firebase Auth (Google, omezeno na doménu), Tailwind CSS,
e-maily přes Nodemailer a Google Workspace SMTP, Ecomail API a Slack webhook,
validace vstupů zod. Prezenční listina je HTML stránka optimalizovaná pro tisk
(bez server-side PDF), přílohy ZoR se generují úpravou oficiálních xlsx vzorů
knihovnou JSZip.

## Bezpečnost

Do administrace pustí jen přihlášení přes Google s ověřeným e-mailem
z `ADMIN_ALLOWED_DOMAIN`. Session cookie platí 5 dní, je
`httpOnly`/`sameSite=lax` (v produkci i `secure`) a ověřuje se přes Admin SDK
(`verifySessionCookie` s `checkRevoked`); odhlášení session zneplatní. Každá
server akce a každý export si přihlášení ověřuje sám. Firestore pravidla jsou
deny-all a veškerý přístup jde přes server. Veřejné formuláře (přihláška,
zpětná vazba, registrace komunity) mají honeypot pole a trojí rate limit
(`src/lib/rateLimit.ts`): podle IP, celkový za formulář a podle e-mailu, na
který se posílá potvrzení. Text z formulářů se do Slacku posílá escapovaný,
odkazy zadávané v administraci musí být `http(s)`. CSV exporty jsou ošetřené
proti formula injection, vstupy se validují s maximálními délkami
a `descriptionHtml` se renderuje jako text. Volitelně lze ve Firestore konzoli
nastavit TTL politiku na kolekci `rateLimits` (pole `expireAt`).

## Datový model

- `events/{id}` – akce: `slug`, pořadové číslo `eventNumber`, výstup ZPP
  (`eventType`), číslo běhu série (`seriesRun`), datum a u vícedenních akcí
  `endDate`, kapacita, `participantCount` (udržováno transakcí), `isOpjak`,
  cílová věková skupina `ageTargetGroup` (RgŠ29), počet podpisů na prezenční
  listině (`signedCount`), texty e-mailů, interní `recordingUrl`.
- `registrations/{id}` – přihlášky napříč akcemi: `eventId`, jméno, e-mail,
  `ageCategory` (1 = 15–29, 2 = 30–64, 3 = 65+), `ageUnverified` (věk jen
  odhadnutý u lidí z reportu docházky), `status`, `attendedMinutes`
  (z reportu docházky), `utm`, `cancelToken`. E-mail může být prázdný u účastníků z papírové prezenčky;
  indikátory je pak rozliší podle jména a hromadné e-maily je přeskočí.
- `outputItems/{id}` – díly obsahových výstupů: `seriesType`, název, popis,
  odkaz, autor, datum, `durationMinutes`, `reach`, `ageTargetGroup`.
- `seriesRuns/{outputId__run}` – ručně uzavřené běhy sérií s datem uzavření.
- `communitySnapshots/{id}` – počet členů komunity k datu.
- `communityMembers/{id}` – členové komunity z registračního formuláře.
- `goodPractices/{outputId}` – evidence příkladů dobré praxe.
- `feedback/{id}` – odpovědi z dotazníku zpětné vazby.
- `counters/events` – čítač pořadových čísel akcí pro krátké odkazy.
- `rateLimits/{bucket:klíč}` – čítač rate limitu (klíč je IP, nebo hash
  e-mailu či „global“).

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
      akce/                        # akce, prezenční listina, docházka, e-maily,
                                   # výsledky zpětné vazby
      vystupy/                     # díly obsahových výstupů
      indikatory/                  # indikátory za období + CSV
      plneni/                      # plnění ZPP, běhy sérií, komunita (CSV),
                                   # příklady dobré praxe (pdp/[outputId])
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
    substitutes.ts                 # postup náhradníků na uvolněná místa
    …                              # Firestore, e-mail, Ecomail, Slack, auth
  templates/zor/                   # oficiální vzory příloh ZoR (xlsx)
public/                            # loga, fonty pro OG obrázky
scripts/                           # historická jednorázová migrace dat
```

## Poznámky

Při větších objemech e-mailů, než dovoluje limit Workspace SMTP, je vhodné
použít SMTP relay nebo transakční e-maily přes Ecomail. Hromadný e-mail se
posílá postupně v rámci jednoho požadavku; u velmi dlouhých seznamů může
narazit na časový limit.

AMOS běží na Next.js 14.2 (poslední verze řady 14). Řada 14 už nedostává
bezpečnostní opravy a `npm audit` na ni hlásí známé zranitelnosti, z nichž
většina se týká funkcí, které AMOS nepoužívá (optimalizace obrázků, middleware).
Přechod na Next.js 15 nebo 16 je doporučený další krok.
Uživatelsky viditelné změny se zapisují do `CHANGELOG.md`.
