# AMOS – administrační a přihlašovací systém OP JAK

AMOS je webová aplikace pro organizaci vzdělávacích akcí a osvětového obsahu
v rámci projektu **Dekarbonizujeme Česko: od kvalitních informací ke kvalitní
diskusi** (reg. č. CZ.02.02.05/00/24_038/0016419, OP JAK).

**Provoz:** nasazeno na Firebase App Hosting, veřejně na **https://akce.faktaoklimatu.cz**.

**Licence:** [Creative Commons CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.cs) –
kód je volně k použití i úpravě, stačí uvést autora (Fakta o klimatu).

Pro více informací napište na michal.berg@faktaoklimatu.cz.

## Co systém umí

**Pro účastníky akcí:**

- Přihlášení na akci přes jednoduchý formulář; pokud je kapacita naplněná,
  systém automaticky zařadí do pořadí náhradníků a uvolní místo, jakmile se
  někdo odhlásí.
- Odhlášení jedním kliknutím a krátký dotazník zpětné vazby po akci.
- Přihlášení k odběru newsletteru přímo z registrace.

**Pro organizátory a administraci projektu:**

- Založení a úprava akce – termín, kapacita, popis, texty automatických
  e-mailů, případně vypnutí povinné publicity OP JAK u akcí mimo projekt.
- Přehled přihlášených s možností změnit jejich stav a hromadně jim napsat.
- Prezenční listina k tisku ve dvou variantách – předvyplněná jmény přihlášených,
  nebo prázdná se sloupcem pro e-mail (akce bez online registrace) – a načtení
  docházky z videokonferenčního reportu na platformě Zoom.
- Evidence dalších výstupů projektu, které nemají účastníky – podcastové
  epizody, videa, grafické materiály.
- Plnění výstupů projektu – kolik akcí a dílů jednotlivých výstupů už proběhlo
  oproti Základním parametrům projektu, uzavírání sérií a počet členů Discordu.
- Indikátory 510 172 a 525 105 za zvolené období (přírůstek i kumulativně),
  s možností stažení do Excelu.
- Podklady pro povinné vykazování v ISKP21+ (Specifické datové položky) za
  zvolené období – přehled i tiskový dokument ke Zprávě o realizaci.
- Kontrola před Zprávou o realizaci – upozorní na nesoulady (délka a forma akce
  vs. ZPP, počty na prezenční listině, chybějící kontakty, rozsah dílů,
  neuzavřené série) a vygeneruje povinné přílohy ZoR vyplněné do oficiálních
  vzorů: Soupisku k plnění indikátoru 510 172 a Přehled účastníků 525 105.
- Evidence příkladů dobré praxe (produkt, indikátor 521 005) – jeden příklad na
  výstup ZPP: stav, vlastník, odkazy, ZoR odevzdání a připomínky ŘO, s podklady
  ze systému (základní údaje a informace o realizaci výstupu) ke zkopírování.
- Registrační formulář online komunity (Discord) na `/klimadiscord` – sbírá
  jméno, e-mail a věkovou kategorii pro vykazování a pak přesměruje na pozvánku
  na Discord server (`communitySignup.inviteUrl` v konfiguraci).
- Sledovaná období ZoR se počítají z harmonogramu v konfiguraci a nabízejí se
  jako předvolby u indikátorů, SDP i kontroly.
- Upozornění na dění v systému (nové registrace) do týmového Slacku.

## Co je potřeba a orientační náklady

- **Google Cloud / Firebase projekt na plánu Blaze** (pay-as-you-go) – App Hosting běží
  na Cloud Run, což bezplatný plán Spark neumožňuje. Vyžaduje připojenou platební kartu,
  ale při tomto rozsahu provozu (řádově desítky až stovky přihlášek měsíčně) se náklady
  typicky drží v rámci bezplatných limitů Cloud Run a Firestore, tedy blízko 0 Kč. Reálný
  aktuální stav je vidět v konzoli Firebase → **Usage and billing**.
- **Vlastní doména** (zde `akce.faktaoklimatu.cz`) – potřeba přístup ke správě DNS.
- **Google Workspace schránka** pro odesílání e-mailů přes SMTP – využívá se existující
  organizační e-mail, žádný nový náklad navíc.
- **Ecomail účet** pro newsletter – nepovinné, placené samostatně podle tarifu organizace
  a počtu kontaktů, nesouvisí s Firebase.
- **Slack workspace** pro notifikace o nových registracích – nepovinné, využívá existující
  workspace organizace.

## Tech stack

- **Next.js 14 (App Router, TypeScript)** – SSR na **Firebase App Hosting** (Cloud Run)
- **Firestore** – databáze (`events`, `registrations`, `rateLimits`)
- **Firebase Auth** – přihlášení do administrace (Google, omezeno na doménu)
- **Tailwind CSS** – design dle vizuálního stylu Fakta o klimatu
- **Nodemailer** – e-maily přes Google Workspace SMTP
- **Ecomail API** + **Slack webhook** – newsletter a notifikace
- Prezenční listina = **HTML stránka optimalizovaná pro tisk** (žádný server-side PDF engine)

## Lokální vývoj

```bash
npm install
cp .env.local.example .env.local   # a vyplnit hodnoty
npm run dev
```

Aplikace běží na http://localhost:3000.

### Potřebné proměnné prostředí

Viz `.env.local.example`. Lokálně je nutné vyplnit:

- `NEXT_PUBLIC_FIREBASE_*` – konfigurace web aplikace z Firebase konzole
  (Project settings → Your apps → Web app).
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` –
  z service account JSON (Project settings → Service accounts → Generate new
  private key). `FIREBASE_PRIVATE_KEY` vlož v uvozovkách i s `\n`.
  (V produkci se nepoužívají – App Hosting jede na Application Default Credentials.)
- `SMTP_*` – Google Workspace (`smtp.gmail.com`, port 465). Jako `SMTP_PASS`
  použij **App Password** odesílacího účtu.
- `ECOMAIL_API_KEY`, `ECOMAIL_LIST_ID` – z Ecomailu (seznam pro newsletter).
- `SLACK_WEBHOOK_URL` – Incoming Webhook do kanálu pro notifikace.
- `ADMIN_ALLOWED_DOMAIN` – povolená doména pro admin (výchozí `faktaoklimatu.cz`).

## Produkce – Firebase App Hosting

Projekt: **`cz-fakta-o-klimatu-akce`** · backend **`prihlasovaci-system`** (region `europe-west4`).
Deploy běží automaticky při pushi do větve `main` propojeného GitHub repozitáře.

### Jednorázové nastavení

1. **App Hosting** → Create backend → propojit GitHub repo, root `/`, live branch `main`.
2. **Authentication** → zapnout poskytovatele **Google**.
   - **Authorized domains** musí obsahovat každou doménu, ze které se přihlašuje
     (`akce.faktaoklimatu.cz` i výchozí `…hosted.app`), jinak `auth/unauthorized-domain`.
3. **Firestore Database** → vytvořit (production mode), nasadit pravidla:
   ```bash
   firebase deploy --only firestore:rules   # deny-all, veškerý přístup jde přes server
   ```
4. **Secrety** do Secret Manageru (názvy dle `apphosting.yaml`) + udělit přístup backendu:
   ```bash
   printf '%s' 'HODNOTA' | firebase apphosting:secrets:set SMTP_PASS --data-file - --force
   #  … stejně pro ECOMAIL_API_KEY, SLACK_WEBHOOK_URL
   firebase apphosting:secrets:grantaccess SMTP_PASS,ECOMAIL_API_KEY,SLACK_WEBHOOK_URL \
     --backend prihlasovaci-system
   ```
5. **IAM** – service account App Hostingu (`firebase-app-hosting-compute@…`) potřebuje
   role *Cloud Datastore User* a *Firebase Authentication Admin*.
6. **Custom doména** `akce.faktaoklimatu.cz` → App Hosting → Domains; v DNS nastavit záznamy
   z wizardu (A na App Hosting IP, ne na IP klasického Hostingu, + TXT a CNAME pro cert).

### Deploy / rollout

Push do `main` spustí rollout sám. Ručně (např. po grantaccess) lze vynutit:
```bash
firebase apphosting:rollouts:create prihlasovaci-system --git-branch main --force
```
> Prázdný commit App Hosting přeskočí („skipped based on rollout triggers“) – pro vynucení
> použij `rollouts:create`. Při souběhu buildů může API vrátit HTTP 409 „unable to queue“ –
> stačí opakovat, až se předchozí build dokončí.

Pomocný lokální skript `deploy.sh` (mimo git) obaluje secrets / rules / push.

## Bezpečnost

- **Auth:** session cookie `httpOnly`/`secure`/`sameSite=lax`, ověřená přes Admin SDK
  (`verifySessionCookie` s `checkRevoked`), přístup omezen na `ADMIN_ALLOWED_DOMAIN`.
- **Firestore:** pravidla deny-all, veškerý přístup výhradně přes server (Admin SDK).
- **Veřejné formuláře** (přihláška, zpětná vazba): **honeypot** pole + **rate limit podle IP**
  (`src/lib/rateLimit.ts`, kolekce `rateLimits`) proti spamu a e-mail bombingu.
- **CSV export** indikátorů je ošetřen proti formula/CSV injection.
- **Validace** vstupů (zod) s max délkami; `descriptionHtml` se renderuje jako text (ne HTML).

> Volitelně: ve Firestore konzoli lze na kolekci `rateLimits` (pole `expireAt`)
> nastavit TTL politiku pro automatický úklid.

## Datový model

- `events/{id}` – metadata akce vč. `eventType`, `capacity`, `participantCount`
  (udržováno transakcí), texty automatických e-mailů, `outputTypeAndNumber`
  pro prezenční listinu, `recordingUrl` (interní URL záznamu u živého nahrávání
  podcastu a webinářů, nezobrazuje se veřejně).
- `registrations/{id}` – centrální evidence přihlášek napříč akcemi
  (`eventId`, jméno, e-mail, `ageCategory` 1/2/3, `status`, `utm`, `cancelToken`).
  `email` může být `""` (prázdný) u účastníků z offline prezenčních listin bez
  e-mailu – hromadný import i indikátory (dedup podle jména místo e-mailu) to
  zohledňují, hromadné e-maily takové účastníky tiše přeskočí.
- `outputItems/{id}` – evidence obsahových výstupů OP JAK bez účastníků
  (grafické a video explainery, podcastová série, záložky webové platformy):
  `seriesType`, `title`, `description`, `url`, `author`, `date`,
  `durationMinutes`, `reach`.
- `seriesRuns/{outputId__run}` – ručně uzavřené série (běhy) výstupů; teprve
  uzavřená série se počítá jako 1 akce do indikátoru 510 172 a do SDP RgŠ27–29.
- `communitySnapshots/{id}` – ručně zadávaný počet členů komunity (Discord) k datu.
- `goodPractices/{outputId}` – evidence příkladů dobré praxe (stav, vlastník, odkazy).
- `communityMembers/{id}` – členové online komunity registrovaní formulářem
  `/klimadiscord` (jméno, e-mail, věková kategorie, jméno na Discordu, souhlas
  s newsletterem); počítají se do indikátoru osob k datu registrace.

- `rateLimits/{bucket:ip}` – čítač rate limitu (fixed window).

Údaje o organizaci a projektu nejsou v kódu, ale v konfiguraci
(`src/config/organizace.ts` a `src/config/projekt.ts`) – viz oddíl
[Nasazení pro jinou organizaci](#nasazení-pro-jinou-organizaci).

Status **účastník / náhradník** se určuje atomicky ve Firestore transakci
(`participantCount` vs. `capacity`). Věkové kategorie dle prezenční listiny OP JAK:
**1 = 15–29 let, 2 = 30–64 let, 3 = 65 a více let**.

## Struktura

```
src/
  app/
    page.tsx                       # veřejný rozcestník akcí
    akce/[slug]/                   # veřejná stránka akce + formulář (SSR, OG tagy)
      og/route.tsx                 # dynamický OG obrázek (next/og)
    zrusit/[token]/                # zrušení účasti přes cancel token
    zpetna-vazba/[slug]/           # veřejný dotazník zpětné vazby
    admin/login/                   # přihlášení (Google)
    admin/(dashboard)/             # chráněná administrace
      page.tsx                     # seznam akcí s obsazeností
      actions.ts                   # server actions adminu
      akce/nova/ , akce/[id]/      # založení, detail, editace
        akce/[id]/prezencni-listina/   # HTML prezenční listina k tisku (page.tsx + PrintButton)
      indikatory/                  # indikátory 510 172 a 525 105 za období + CSV export
      plneni/                      # plnění výstupů ZPP, uzavírání sérií, Discord
      sdp/                         # podklady SDP za období (přehled, dokument, CSV)
      kontrola/                    # kontrola nesouladů před ZoR
      vystupy/                     # evidence obsahových výstupů (explainery, podcast),
                                   # novy/ a [id]/edit/ sdílí OutputItemForm s výběrem
                                   # typu a načtením metadat z URL (viz outputMetadata.ts)
    api/auth/session/              # vytvoření/zrušení session cookie
  components/                      # Header, OpjakPublicity, admin/EventForm,
                                   # admin/OutputItemForm, …
  config/projekt.ts                # výstupy projektu dle ZPP a cílové hodnoty indikátorů
  lib/                             # firebaseAdmin, firebaseClient, auth, events,
                                   # registrations, email, ecomail, slack, rateLimit,
                                   # outputs, outputMetadata, feedback, utils,
                                   # validation, constants, zpp (pomocné funkce nad
                                   # konfigurací), reporting (510 172, 525 105, plnění),
                                   # sdp, checks (kontrola před ZoR), plneni
public/fonts/                      # DejaVu Sans – používá OG route (next/og)
```

## Prezenční listina

Generuje se jako **HTML stránka k tisku** na `/admin/akce/<id>/prezencni-listina`
(otevře se v novém tabu, tlačítko **Tisk** → uložit jako PDF). Tisk řeší `@media print`
(schová admin navigaci), češtinu i fonty zajišťuje prohlížeč. Layout je laděný tak,
aby se hlavička, patička a ~15 řádků účastníků vešly na jednu A4. Varianta
`?varianta=prazdna` je prázdná listina se sloupcem pro e-mail pro akce bez
online registrace (kontakty účastníků musí příjemce na vyžádání poskytnout pro
evaluaci). Druh a číslo výstupu se doplní z typu akce.

## Výstupy (obsahové série)

Vedle akcí s účastníky eviduje projekt i čistě obsahové výstupy bez registrací –
sérii grafických a video explainerů, podcastovou sérii a záložky webové platformy. Spravuje se na
`/admin/vystupy` jedním formulářem (`OutputItemForm`, stejný koncept jako u akcí:
seznam + `novy/` + `[id]/edit/`), kde se nejdřív zadá URL publikovaného dílu
a tlačítkem **Načíst data** se zkusí ze stránky automaticky vytáhnout název, popis,
autor/autoři, datum a u podcastu a videa i délka dílu (z RSS podcastu, resp.
ze stránky YouTube včetně počtu zhlédnutí) (`src/lib/outputMetadata.ts`, per-doménové parsery pro
faktaoklimatu.cz/explainery, 2050podcast.cz/epizody a YouTube – jinak obecný
Open Graph fallback). Vstup se dá vždy ručně opravit. Při přidání se kontroluje
duplicitní URL; pokud už existuje, nabídne se přepsání existujícího záznamu místo
založení duplicity.

## Nasazení pro jinou organizaci

AMOS je připravený pro organizace ve **stejné výzvě OP JAK 02_24_038, aktivitě
4.1**: pravidla indikátorů 510 172 a 525 105, číselníky SDP RgŠ27–30 a vzory
příloh ZoR jsou dané výzvou a zůstávají v kódu. Vše, co je specifické pro
organizaci a projekt, je ve dvou konfiguračních souborech.

Co se mění:

1. **`src/config/organizace.ts`** – název organizace a právnické osoby (příjemce),
   správce osobních údajů, web, GDPR stránka, adresa AMOS, doména pro přihlášení
   do administrace, kontaktní a notifikační e-mail, odkaz na zdrojový kód, loga,
   YouTube kanál se záznamy a texty, ve kterých se organizace jmenuje (titulky,
   podpis e-mailů, otázka zpětné vazby, souhlas s newsletterem).
2. **`src/config/projekt.ts`** – název a registrační číslo projektu, publicita,
   výstupy podle ZPP (číslo, název, četnost, počet dílů v sérii, rozsah, forma,
   metody, vícedenní akce, téma podaktivity, varianty SDP včetně textů „Jiné“,
   nápovědy formuláře dílů), indikátory s cílovými hodnotami, číslo klíčové
   aktivity a texty témat pro Soupisku, harmonogram sledovaných období ZoR a
   nabídka zdrojů dosahu.
3. **Loga v `public/`** – soubory uvedené v `ORGANIZATION.logo` a `logoIcon`.
4. **Nasazení** – `apphosting.yaml` (proměnné prostředí: Firebase projekt,
   doména, povolená doména administrace, e-maily, SMTP odesílatel), `deploy.sh`
   (Firebase projekt a doména) a tajné hodnoty (SMTP heslo, Firebase Admin klíč,
   Ecomail, Slack) přes Secret Manager. Vzor proměnných je v `.env.local.example`.

Při buildu i startu se konfigurace automaticky kontroluje (`src/config/validate.ts`):
unikátní id a čísla výstupů, součet četností proti cílové hodnotě indikátoru
akcí, texty u variant „Jiné“, témata podaktivit, harmonogram ZoR a URL. Chyba
zastaví build se seznamem problémů.

Na co dát pozor:

- **Id výstupů** (`id` v `ZPP_OUTPUTS`) se ukládají do databáze u akcí a dílů –
  po zahájení evidence je neměňte, jen přidávejte nové.
- **Načítání metadat dílů** z odkazu má kromě YouTube a obecného webu parsery
  pro weby Fakt o klimatu (`metadata.parser` u výstupu). Pro web jiné
  organizace se použije obecné načtení (název a popis), případně je potřeba
  doplnit parser do `src/lib/outputMetadata.ts`.
- **Vzory příloh ZoR** (`src/templates/zor/`) jsou vzory výzvy 02_24_038. Pokud
  ŘO vydá novou verzi, nahraďte soubory a ověřte mapování sloupců v
  `src/lib/zorPrilohy.ts`.
- **Registrace do komunity `/klimadiscord`** je specifická pro tento projekt
  (Discord komunita). Jiné organizace ji nemají – u výstupu komunity vynechají
  `communitySignup` a stránka pak vrací 404.
- **Jiná výzva nebo aktivita** (jiné indikátory, SDP nebo vzory) vyžaduje
  úpravy kódu, nejen konfigurace.

## Poznámky

- E-maily přes Workspace SMTP mají denní limit (~2000 příjemců/den). Při větších
  objemech zvaž SMTP relay nebo transakční e-maily přes Ecomail.
