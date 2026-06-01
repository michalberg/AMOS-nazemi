# Přihlašovací systém na akce – Fakta o klimatu (OP JAK)

Webová aplikace pro přihlašování veřejnosti na akce pořádané v rámci projektu
**Dekarbonizujeme Česko: od kvalitních informací ke kvalitní diskusi**
(reg. č. CZ.02.02.05/00/24_038/0016419, OP JAK).

Každá akce má vlastní veřejnou URL (`/akce/<slug>`) s dynamickými OG tagy,
registračním formulářem, logikou náhradníků podle kapacity, automatickými
e-maily, napojením na Ecomail a Slack a administrací včetně exportu PDF
prezenční listiny dle vzoru OP JAK.

## Tech stack

- **Next.js 14 (App Router, TypeScript)** – SSR na **Firebase App Hosting**
- **Firestore** – databáze (`events`, `registrations`)
- **Firebase Auth** – přihlášení do administrace (Google, omezeno na doménu)
- **Tailwind CSS** – design dle vizuálního stylu Fakta o klimatu
- **Nodemailer** – e-maily přes Google Workspace SMTP
- **@react-pdf/renderer** – PDF prezenční listina
- **Ecomail API** + **Slack webhook**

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
- `SMTP_*` – Google Workspace (`smtp.gmail.com`, port 465). Jako `SMTP_PASS`
  použij **App Password** účtu `akce@faktaoklimatu.cz`.
- `ECOMAIL_API_KEY`, `ECOMAIL_LIST_ID` – z Ecomailu (seznam pro newsletter).
- `SLACK_WEBHOOK_URL` – Incoming Webhook do kanálu pro notifikace.
- `ADMIN_ALLOWED_DOMAIN` – povolená doména pro admin (výchozí `faktaoklimatu.cz`).

## Firebase nastavení (jednorázově)

1. **Authentication** → zapnout poskytovatele **Google**.
2. **Firestore Database** → vytvořit databázi (production mode).
3. Nasadit pravidla: `firebase deploy --only firestore:rules`
   (veškerý přístup jde přes server, klientský přístup je zakázán).

## Nasazení na Firebase App Hosting

1. `firebase experiments:enable webframeworks` (pokud potřeba) a propojit
   GitHub repozitář přes **App Hosting** v konzoli, nebo:
   ```bash
   firebase apphosting:backends:create
   ```
2. Tajné hodnoty ulož do Secret Manageru (názvy odpovídají `apphosting.yaml`):
   ```bash
   firebase apphosting:secrets:set SMTP_PASS
   firebase apphosting:secrets:set ECOMAIL_API_KEY
   # … atd. pro všechny secret: položky v apphosting.yaml
   ```
3. Push do propojené větve spustí build a deploy (App Hosting používá
   Application Default Credentials Cloud Runu – server. Firebase Admin SDK
   tedy nepotřebuje `FIREBASE_PRIVATE_KEY` v produkci).
4. **Custom doména** `akce.faktaoklimatu.cz` → App Hosting → Domains.

## Datový model

- `events/{id}` – metadata akce vč. `eventType`, `capacity`, `participantCount`
  (udržováno transakcí), texty automatických e-mailů, `outputTypeAndNumber`
  pro prezenční listinu.
- `registrations/{id}` – centrální evidence přihlášek napříč akcemi
  (`eventId`, jméno, e-mail, `ageCategory` 1/2/3, `status`, `utm`, `cancelToken`).

Věkové kategorie jsou sjednocené dle prezenční listiny OP JAK:
**1 = 15–29 let, 2 = 30–64 let, 3 = 65 a více let**.

## Struktura

```
src/
  app/
    page.tsx                       # veřejný rozcestník akcí
    akce/[slug]/                   # veřejná stránka akce + formulář (SSR, OG tagy)
    zrusit/[token]/                # zrušení účasti
    admin/login/                   # přihlášení (Google)
    admin/(dashboard)/             # chráněná administrace
      page.tsx                     # seznam akcí s obsazeností
      actions.ts                   # server actions adminu
      akce/nova/ , akce/[id]/      # založení, detail, editace, PDF route
    api/auth/session/              # vytvoření/zrušení session cookie
  components/                      # Header, OpjakPublicity, admin/EventForm, RichTextEditor
  lib/                             # firebaseAdmin, firebaseClient, auth, events,
                                   # registrations, email, ecomail, slack, pdf, utils, validation
public/fonts/                      # DejaVu Sans (čeština v PDF)
```

## Poznámky

- **Logo v hlavičce** je dočasně textové; po dodání assetu `logofaktakruh.png`
  jej lze vložit do `src/components/Header.tsx`.
- **Logo Fakta o klimatu v PDF** je dočasně textové; banner EU + MŠMT se načítá
  z `faktaoklimatu.cz`. Pro plnou shodu se vzorem lze doplnit lokální logo.
- E-maily přes Workspace SMTP mají denní limit (~2000 příjemců/den). Při větších
  objemech zvaž SMTP relay nebo transakční e-maily přes Ecomail.
