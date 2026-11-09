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
- Prezenční listina k tisku i pro online akce, včetně načtení docházky
  z videokonferenčního reportu na platformě Zoom.
- Evidence dalších výstupů projektu, které nemají účastníky – podcastové
  epizody, videa, grafické materiály.
- Přehled plnění indikátorů – kolik akcí a účastníků už proběhlo oproti
  plánu, s možností stažení do Excelu.
- Podklady pro povinné vykazování v ISKP21+ (Specifické datové položky) –
  systém sám vyhodnotí, pod jaké téma a typ akce daná aktivita spadá, a
  připraví přehled i tiskový dokument ke Zprávě o realizaci.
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
  (grafické a video explainery, podcastová série): `seriesType`, `title`,
  `description`, `url`, `author`, `date`. Cílové počty dílů (10/10/25) a čísla
  výstupů dle grantu (4.1.2.1/4.1.2.2/4.1.0.1) jsou v `src/lib/types.ts`.
- `rateLimits/{bucket:ip}` – čítač rate limitu (fixed window).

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
      indikatory/                  # přehled indikátorů (účastníci i výstupy) + CSV export
      vystupy/                     # evidence obsahových výstupů (explainery, podcast),
                                   # novy/ a [id]/edit/ sdílí OutputItemForm s výběrem
                                   # typu a načtením metadat z URL (viz outputMetadata.ts)
    api/auth/session/              # vytvoření/zrušení session cookie
  components/                      # Header, OpjakPublicity, admin/EventForm,
                                   # admin/OutputItemForm, …
  lib/                             # firebaseAdmin, firebaseClient, auth, events,
                                   # registrations, email, ecomail, slack, rateLimit,
                                   # indicators, outputs, outputMetadata, feedback,
                                   # utils, validation, constants
public/fonts/                      # DejaVu Sans – používá OG route (next/og)
```

## Prezenční listina

Generuje se jako **HTML stránka k tisku** na `/admin/akce/<id>/prezencni-listina`
(otevře se v novém tabu, tlačítko **Tisk** → uložit jako PDF). Tisk řeší `@media print`
(schová admin navigaci), češtinu i fonty zajišťuje prohlížeč. Layout je laděný tak,
aby se hlavička, patička a ~15 řádků účastníků vešly na jednu A4.

## Výstupy (obsahové série)

Vedle akcí s účastníky eviduje projekt i tři čistě obsahové výstupy bez registrací –
sérii grafických a video explainerů a podcastovou sérii. Spravuje se na
`/admin/vystupy` jedním formulářem (`OutputItemForm`, stejný koncept jako u akcí:
seznam + `novy/` + `[id]/edit/`), kde se nejdřív zadá URL publikovaného dílu
a tlačítkem **Načíst data** se zkusí ze stránky automaticky vytáhnout název, popis,
autor/autoři a datum (`src/lib/outputMetadata.ts`, per-doménové parsery pro
faktaoklimatu.cz/explainery, 2050podcast.cz/epizody a YouTube – jinak obecný
Open Graph fallback). Vstup se dá vždy ručně opravit. Při přidání se kontroluje
duplicitní URL; pokud už existuje, nabídne se přepsání existujícího záznamu místo
založení duplicity.

## Poznámky

- E-maily přes Workspace SMTP mají denní limit (~2000 příjemců/den). Při větších
  objemech zvaž SMTP relay nebo transakční e-maily přes Ecomail.
