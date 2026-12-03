# AMOS pro NaZemi – odlišnosti od verze Fakt o klimatu

Tento repozitář je instance AMOS pro organizaci **NaZemi, z. s.** a její projekt
**Transformací k udržitelnosti** (reg. č. CZ.02.02.05/00/24_038/0016531). Vychází
z AMOS, který vyvinula organizace Fakta o klimatu
(https://github.com/faktaoklimatu/prihlasovaci-system), a je šířen pod stejnou
licencí [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.cs).

Popis systému, pojmů a postupu nasazení je v [README](README.md), které zůstává
shodné s verzí Fakt o klimatu. Tento soubor popisuje, čím se instance NaZemi
od ní liší a co v README pro NaZemi neplatí. Otevřené úkoly jsou v
[TODO.md](TODO.md).

## Stav

Instance je ve vývoji. Doména, přístup do administrace a odesílání e-mailů
jsou zatím nastavené na vývojové hodnoty (Michal Berg, Fakta o klimatu)
a v systému nejsou skutečná data účastníků. Co je potřeba přepnout před
předáním NaZemi, uvádí oddíl „Přepnout při předání NaZemi“ v TODO.md.

## Projekt a výstupy

Projekt NaZemi patří do stejné výzvy 02_24_038, ale do **aktivity 4.2**, zatímco
verze Fakt o klimatu je pro aktivitu 4.1. Kód aktivitu natvrdo nepředpokládá,
takže rozdíl řeší jen konfigurace: v `src/config/projekt.ts` je číslo klíčové
aktivity `KA_4_2` a přesné texty témat 4.2.1 až 4.2.4 převzaté z číselníku vzoru
Soupisky k indikátoru 510 172. Pravidla indikátorů, číselníky SDP a vzory příloh
ZoR jsou pro obě aktivity stejné.

Výstupy odpovídají schváleným Základním parametrům projektu: dvanáct výstupů
v tématech 4.2.1 až 4.2.4 a metodika GreenComp z tabulky Výstupy aktivity 4.
Cílové hodnoty indikátorů jsou 191 osvětových akcí (510 172), 1880 osob
(525 105), jeden produkt (521 005) a jedna organizace (510 105), protože projekt
nemá partnera. Termíny projektu (1. 6. 2026 až 31. 12. 2028) jsou z Rozhodnutí,
varianty SDP ze žádosti a počty účastníků podle výstupů z Podrobného popisu
realizace aktivit.

Podstatný rozdíl je ve způsobu, jakým ZPP NaZemi počítají online výstupy.
Fakta o klimatu vykazují například podcast jako jednu sérii o 25 dílech, která
se do 510 172 započte jednou. NaZemi uvádějí u zpravodajů, příspěvků na
sociálních sítích, populárně naučných textů a stránek webové knihovny četnost
po kusech (25, 50, 5 a 30), takže každý kus je samostatná osvětová akce. Proto
mají tyto výstupy `runs` rovné počtu kusů a `unitsPerRun: 1`. Současný kód je
přesto bere jako série a každý kus se musí ručně uzavřít na stránce Plnění
výstupů; úprava je navržená v TODO.md.

Generace symbiocén, Akademie transformace a Inspirační fórum jsou vícedenní
akce (`multiDay`). Jeden běh programu je v AMOS jedna akce a do 510 172 se
započítá k datu svého konce, stejně jako Akademie ochrany klimatu u Fakt o
klimatu.

## Funkce, které NaZemi nevyužívá

Projekt nemá webináře, proto není nastaven kanál se záznamy
(`webinarRecordingsUrl: null`) a potvrzovací e-maily ho nezmiňují. Nemá ani
online komunitu, takže stránka `/klimadiscord` vrací 404. Načítání metadat dílů
používá obecný parser (název a popis stránky); parsery pro explainery a podcast
Fakt o klimatu se nepoužijí.

## Organizace a vizuál

Údaje o organizaci jsou v `src/config/organizace.ts`. Logo a ikona v `public/`
jsou převzaté z webu nazemi.cz (`logo-nazemi.svg` převedené do PNG). Hnědá
barva loga `#534741` slouží jako barva značky pro nadpisy, tlačítka, odkazy
a tmavé plochy. Běžný text je téměř černý (`#1E1B19`), sekundární tmavě šedý
(`#55504C`) a pozadí neutrální světlé (`#F5F3F0`). První verze s hnědým textem
na krémovém pozadí (`#FFFAF3`) byla v administraci špatně čitelná; současné
barvy mají kontrast 15:1 u textu, 7:1 u sekundárního textu a 8:1 u hnědé.
Písmo zůstává Inter, které používá i web NaZemi.

Logolink povinné publicity (EU a MŠMT) je stejný pro všechny příjemce OP JAK
a je uložený jako `public/eu-msmt-publicita.jpg`, aby se nenačítal z cizího webu.

## Co v README neplatí

Úvod README popisuje projekt Fakt o klimatu a jeho adresu
akce.faktaoklimatu.cz. Oddíl „Provoz u Fakt o klimatu“ se týká jen jejich
instance (Firebase projekt `cz-fakta-o-klimatu-akce`, Discord). Hodnoty
v `apphosting.yaml` a `.firebaserc` budou po založení Firebase projektu NaZemi
přepsané; do té doby v nich zůstávají hodnoty Fakt o klimatu a nesmí se z nich
nasazovat.

## Úpravy kódu proti verzi Fakt o klimatu

Obě dosavadní úpravy slouží lokálnímu vývoji proti Firebase emulátorům
a v produkci se nijak neprojeví. Hodí se i verzi Fakt o klimatu, proto jsou
vhodné k nabídnutí do původního repozitáře.

**Přihlašování proti emulátoru** (`src/lib/firebaseClient.ts`). Je-li nastavena
proměnná `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST`, prohlížečová část se
připojí k emulátoru Authentication místo ke Google. Serverová část (Admin SDK)
se na emulátory přepíná sama podle `FIREBASE_AUTH_EMULATOR_HOST`
a `FIRESTORE_EMULATOR_HOST`, prohlížeč ale potřebuje adresu výslovně.

**Firestore bez REST v emulátoru** (`src/lib/firebaseAdmin.ts`). Verze Fakt
o klimatu zapíná `preferRest: true`, protože gRPC v některých prostředích
selhává. S tímto nastavením ale klient emulátor ignoruje a hledá Google
credentials. Při nastaveném `FIRESTORE_EMULATOR_HOST` se proto REST nepoužije;
v produkci zůstává zapnutý jako dosud.

Každá další úprava kódu se sem zapíše i s důvodem.

## Lokální vývoj bez Google Cloudu

Instanci jde ladit celou na vlastním počítači, bez Firebase projektu,
fakturace a domény. Příkaz `npm run dev:local` (`scripts/dev-local.sh`) spustí
Firebase emulátory Authentication a Firestore, Mailpit pro zachytávání
e-mailů a vývojový server Next.js s proměnnými z `.env.emulator`. Ten soubor
neobsahuje nic tajného: projekt `demo-amos-nazemi` je fiktivní (předpona
`demo-` zaručuje, že se emulátory nepřipojí k žádnému skutečnému projektu)
a e-maily končí v Mailpitu.

Aplikace běží na http://localhost:3000, data a uživatelé emulátorů jsou vidět
na http://localhost:4000 a zachycené e-maily na http://localhost:8025.
Přihlášení do administrace otevře místo Google okno emulátoru, kde stačí
zadat libovolnou adresu na doméně nazemi.cz nebo faktaoklimatu.cz.
Data emulátorů se při ukončení (Ctrl+C) uloží do `.emulator-data/` (není
v gitu) a při dalším spuštění se načtou; smazáním adresáře se začne načisto.

Potřeba je Java 21 (`brew install openjdk@21`), Mailpit (`brew install mailpit`)
a Firebase CLI. Konfigurace emulátorů (porty) je v `firebase.json`.

## Přebírání oprav z verze Fakt o klimatu

Původní repozitář je v lokálním klonu nastavený jako remote `upstream` se
zakázaným pushem, aby do něj nešlo nic omylem odeslat. Opravy se přebírají
takto:

```bash
git fetch upstream
git merge upstream/main
```

Konflikty se dají čekat jen v souborech, které se liší záměrně:
`src/config/organizace.ts`, `src/config/projekt.ts`, `apphosting.yaml`,
`.firebaserc`, `firebase.json`, `package.json` (skript `dev:local`), úvod
`README.md` a soubory s úpravami kódu uvedené výše. V konfiguraci se vždy ponechají hodnoty NaZemi
a převezmou se jen nová pole nebo změněná struktura. Po sloučení je potřeba
spustit `npm run build`: kontrola konfigurace upozorní, pokud nové pole chybí
nebo nesedí součet četností s indikátorem 510 172.
