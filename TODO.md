# AMOS pro NaZemi – otevřené úkoly

Instance AMOS pro projekt NaZemi, z. s. **Transformací k udržitelnosti**
(CZ.02.02.05/00/24_038/0016531, aktivita 4.2). Vychází z AMOS od Fakt o klimatu
(https://github.com/faktaoklimatu/prihlasovaci-system, licence CC BY 4.0).

Soubor obsahuje jen to, co ještě zbývá. Na začátku jsou otázky pro NaZemi,
na jejichž odpovědích závisí úkoly v další části (odkazují na číslo otázky).
Hotové položky se mažou, popis provedených úprav je v NAZEMI.md a v historii
gitu. Soubor je oddělený od README, aby změny README šly přebírat z repozitáře
Fakt o klimatu bez konfliktů.

## Otázky pro NaZemi

Ke každé otázce je uvedeno, co je v AMOS nastaveno teď.

**Vykazování a parametry výstupů**

1. **Konec 1. sledovaného období ZoR.** Není v žádosti, ZPP ani Rozhodnutí,
   je v harmonogramu zpráv o realizaci v ISKP21+. Teď se počítá 6 měsíců od
   1. 6. 2026, 1. období tedy končí 30. 11. 2026.
2. **Typ výstupu (RgŠ28) u jednotlivých výstupů.** Žádost uvádí typy bez
   přiřazení k výstupům, zvolil jsem nejbližší variantu: přednášky
   a semináře (4.2.1.1), aktivizační exkurze (4.2.3.2) a pobyty venku
   (4.2.4.1) Workshopy, participativní setkání (4.2.4.2) Diskuzní fóra,
   populárně naučné texty (4.2.1.4) Weby, webové záložky, metodika (4.2.0.1)
   Sdílení dobré praxe, kampaň na sociálních sítích (4.2.1.3) Profily na
   sociálních sítích (žádost uvádí i Webové kampaně, kvízy, ankety).
3. **Kanál (RgŠ30) u kampaně na sociálních sítích (4.2.1.3).** V žádosti jsou
   Facebook i Instagram, AMOS umožňuje jeden kanál na výstup. Teď je nastaven
   Instagram.
4. **Výchozí cílová věková skupina (RgŠ29)** u jednotlivých výstupů. Volena
   podle Podrobného popisu, u každé akce a dílu ji lze změnit.
5. **Délka přednášek (4.2.1.1) a participativních setkání (4.2.4.2).** ŘO
   kontroluje délku každé akce proti ZPP (2 h, resp. 4 h), Podrobný popis
   počítá i s kratšími formáty (poznámka v NAZEMI.md, Poznámky pro NaZemi).
   Budete žádat o změnu parametru výstupu?
6. **Metodika GreenComp.** ZPP ji vede v tabulce výstupů aktivity 4 jen jako
   „4.2“ a započítává do 510 172 (190 + 1 = 191). V AMOS má číslo `4.2.0.1`,
   které jsem zvolil sám. Jak ji vykazujete?
7. **Rozpad cíle 525 105 (1880 osob) podle výstupů.** Z dokumentů: přednášky
   1000, Generace symbiocén 40, Akademie transformace 40, fórum 80, exkurze 50,
   participativní setkání 500, celkem 1710. Připadá zbývajících 170 na pobyty
   venku?

**Online výstupy**

8. **Kampaň na sociálních sítích: co je jeden příspěvek.** ZPP uvádí jen
   „2 profily na sociálních sítích, 50 příspěvků“. Počítá se stejný příspěvek
   na Facebooku i Instagramu jednou, nebo dvakrát? Počítají se i příspěvky
   na vlastním Instagramu Generace symbiocén?
9. **Webová knihovna (4.2.1.5).** V AMOS je jedna URL jeden díl, opakovaná
   aktualizace téže stránky se tedy započítá jen jednou. Odpovídá to tomu,
   jak počítáte 30 stránek?
10. **Metrika dosahu u online výstupů.** Jaké číslo budete u každého výstupu
    vykazovat (například otevření zpravodaje, dosah příspěvku, zobrazení
    stránky) a odkud ho berete?
11. **Načítání příspěvků z Facebooku a Instagramu.** Bez přihlášení to nejde,
    teď se díly vyplňují ručně. Kdo bude AMOS vyplňovat a je správcem
    stránek? Možnosti: propojení přes Graph API Mety (správce stránky jednou
    propojí, pak se dosah načítá sám; Instagram musí být firemní nebo tvůrčí
    účet propojený se stránkou), nebo import CSV exportu z Meta Business
    Suite jednou za období (potřeba ukázkový export). Nebo zůstat u ručního
    vyplňování?
12. **Akce Flowmakers.** Odkazy z kalendáře s parametrem `?site=flowmakers` se
    nedají načíst. Budete tyto akce zadávat do AMOS?

**Údaje pro ostrý provoz**

13. **Stránka projektu na nazemi.cz** (odkaz v patičce stránek a e-mailů).
    Teď vede na úvodní stránku webu.
14. **Newsletter.** Používáte Ecomail? Pokud ano, ID seznamu a API klíč, jinak
    se souhlas s newsletterem na formulářích nenabízí.
15. **Doména** pro AMOS (je v odkazech v e-mailech a v QR kódech).
16. **E-maily:** kontaktní adresa v e-mailech účastníkům, adresa pro
    upozornění na nové přihlášky, schránka pro odesílání (SMTP) a adresy pro
    zkušební e-maily.
17. **Přístup do administrace:** celá doména nazemi.cz, nebo výčet adres?
18. **Účty:** pod čím poběží Firebase projekt a fakturace (Google Cloud účet
    NaZemi) a kam převést repozitář na GitHubu.
19. **Ochrana osobních údajů:** pokrývají zásady na nazemi.cz evidenci
    účastníků pro OP JAK? Na jakou stránku má vést odkaz?

## Úpravy podle odpovědí NaZemi

- [ ] Konfigurace výstupů a období v `src/config/projekt.ts`: `firstPeriodEnd`
  v `ZOR_SCHEDULE` (1), RgŠ28 (2), RgŠ30 (3), výchozí věkové skupiny (4),
  číslo výstupu metodiky (6), rozpad 525 105 (7). Po změně `npm run build`
  (kontrola konfigurace).
- [ ] Kampaň na sociálních sítích (8): pokud se příspěvek na obou sítích
  počítá jednou, doplnit dílu druhé pole pro URL a dosah po sítích; pokud
  dvakrát, nic neměnit, zadávají se dva díly.
- [ ] Nápověda k metrice dosahu u pole dosahu podle výstupu (10), doplnit do
  konfigurace výstupů.
- [ ] Načítání z Facebooku a Instagramu podle zvolené varianty (11).
- [ ] Načítání akcí Flowmakers (12), pokud je budou zadávat.
- [ ] `PROJECT.infoUrl` (13), `ECOMAIL_LIST_ID` a secret `ECOMAIL_API_KEY` (14).
- [ ] Upravit poznámky pro NaZemi v NAZEMI.md podle odpovědí (5, 8, 9).

## Testovací instance na webu

- [ ] Rozhodnout, kde bude Firebase projekt: v organizaci FoK (potřeba role
  Project Creator na složce a Billing Account User na fakturačním účtu od
  správce GCP ve FoK), nebo pod samostatným účtem s vlastní fakturací (snazší
  předání NaZemi). Michal zatím nemá oprávnění zakládat projekty ve FoK.
- [ ] Firebase projekt `amos-nazemi` (plán Blaze, region EU), Firestore
  `(default)` s `firestore.rules`, Authentication s poskytovatelem Google
  (ručně v konzoli) a autorizovanými doménami.
- [ ] Webová aplikace a `NEXT_PUBLIC_FIREBASE_*` do `apphosting.yaml`,
  přepsat v něm i ostatní hodnoty Fakt o klimatu a `.firebaserc`.
- [ ] App Hosting backend, secrety, první nasazení. Testovací data jsou
  zapnutá (`DEMO_DATA_ENABLED: "true"`), NaZemi si je naplní tlačítkem na
  úvodní stránce administrace.
- [ ] Vlastní doména a DNS záznamy.

## Předání NaZemi

Teď jsou nastavené vývojové hodnoty Michala Berga (Fakta o klimatu).

- [ ] Doména (15): `ORGANIZATION.baseUrl` (`src/config/organizace.ts`)
  a `NEXT_PUBLIC_BASE_URL` (`apphosting.yaml`), před prvními skutečnými
  přihláškami.
- [ ] E-maily (16): `contactEmail`, `adminNotifyEmail`, `ADMIN_NOTIFY_EMAIL`,
  `EMAIL_TEST_RECIPIENTS`, `SMTP_USER`, `SMTP_FROM` a secret `SMTP_PASS`.
  Kontaktní adresa se ukládá do textu e-mailů při založení akce, proto ji
  přepnout dřív, než se založí první skutečné akce.
- [ ] Přístup do administrace (17): `adminAllowedDomain`
  a `ADMIN_ALLOWED_DOMAIN`.
- [ ] Firebase projekt a GitHub repozitář (18): předat NaZemi (Owner a jejich
  fakturační účet), nebo založit nový projekt na jejich účtu a přenést data;
  upravit `.firebaserc`, `NEXT_PUBLIC_FIREBASE_*` a `sourceCodeUrl`.
- [ ] `gdprPolicyUrl` (19).
- [ ] **Vypnout testovací data**, až NaZemi testovací instanci vyzkouší:
  smazat je tlačítkem v administraci, nastavit `DEMO_DATA_ENABLED`
  v `apphosting.yaml` na `"false"` a nasadit. Panel a `src/lib/demoData.ts`
  pak lze odstranit, pokud nebudou potřeba pro lokální vývoj (tam fungují
  automaticky proti emulátoru).

## Převzetí do verze Fakt o klimatu

- [ ] Převzít obecné úpravy do repozitáře Fakt o klimatu (push do něj je
  z tohoto klonu zakázaný, převzetí jde přes samostatnou větev a pull request
  v jejich repozitáři): lokální vývoj s emulátory a Mailpitem, obecnější
  otázka zpětné vazby, hláška při prázdném načtení dat dílu, zvýraznění
  aktuální sekce v menu administrace (bez barev NaZemi), předvyplnění výchozí
  věkové skupiny podle typu ve formuláři akce i dílu, mírnější upozornění na
  účastníky bez kontaktu, tlačítko s testovacími daty, výchozí právě skončené
  období ZoR, texty jen k funkcím projektu (`PROJECT_HAS_*`), úvodní věty
  stránek a Nápověda, přejmenování na Online výstupy a díly, popisky
  formuláře akce, načtení obrázku pro sdílení ze stránky akce.
  Nepřebírat: hlášky u Facebooku a Instagramu, automatické započítání
  samostatných dílů (FoK má obsah jen jako série), vizuál a načítání
  z kalendáře NaZemi.

## Později

- [ ] Detail akce rozdělit na části „Před akcí“ a „Po akci“.
- [ ] Komentáře v kódu zmiňují `akce.faktaoklimatu.cz`
  (`src/app/[code]/page.tsx`, `src/app/akce/[slug]/qr/page.tsx`,
  `src/lib/events.ts`). Funkčně nevadí.
