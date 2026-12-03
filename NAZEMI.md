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
mají tyto výstupy `runs` rovné počtu kusů a `unitsPerRun: 1`. Každý kus se do
510 172 započítá sám k datu zveřejnění, bez ručního uzavírání (viz Úpravy kódu).
Pole `scope` (sloupec Rozsah v soupisce 510 172) obsahuje přesné znění sloupce
Rozsah ze ZPP, bez četnosti (například „1 mailing list“, ne „1 mailing list,
25 zpravodajů“), protože ŘO soupisku se ZPP porovnává. Mezi zdroji dosahu je kromě Ecomailu i Mailchimp, protože Podrobný popis
uvádí oba nástroje.

Generace symbiocén, Akademie transformace a Inspirační fórum jsou vícedenní
akce (`multiDay`). Jeden běh programu je v AMOS jedna akce a do 510 172 se
započítá k datu svého konce, stejně jako Akademie ochrany klimatu u Fakt o
klimatu. Účastníci se registrují jednou na celý běh, prezenční listina se vede
na každém setkání zvlášť (vytiskne se z detailu akce), stejně jako u akademie
Fakt o klimatu.

## Poznámky pro NaZemi k zadávání akcí a výstupů

**Délka akcí hlídaná řídicím orgánem.** ŘO porovnává délku každé akce
s rozsahem v ZPP a s časem na prezenční listině, a to velmi pečlivě. Kratší
akce hrozí neuznáním. AMOS proto u akce kratší, než stanoví ZPP, hlásí chybu
na stránce Kontrola ZoR. Pozor hlavně na dva výstupy, kde Podrobný popis
realizace počítá s kratšími formáty, než připouští ZPP:

- Participativní přednášky a semináře (4.2.1.1): ZPP stanoví 2 hodiny,
  Podrobný popis počítá i s přednáškami na 60–90 minut. Každá akce musí trvat
  nejméně 2 hodiny.
- Participativní setkání (4.2.4.2): ZPP stanoví 4 hodiny, Podrobný popis
  „v průměru 4 hodiny“. ŘO průměr nepočítá, každé setkání musí trvat nejméně
  4 hodiny.

Pokud je kratší formát potřeba, je nutné požádat o změnu parametru výstupu
v ISKP21+ dřív, než se akce uskuteční. Rozsah hlídaný AMOS je pak potřeba
upravit v `src/config/projekt.ts` (`durationMinutes`). Exkurze a pobyty venku
mají v ZPP 3 hodiny.

**Zpravodaje (4.2.1.2) potřebují URL.** Každý díl v AMOS musí mít adresu.
U zpravodaje je to odkaz na webovou verzi („zobrazit v prohlížeči“), kterou
vytvoří Ecomail i Mailchimp. Odkaz musí fungovat i pro kontrolu ze strany ŘO,
tedy bez přihlášení.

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
(`#55504C`) a pozadí světle mátové `#F3FFFF`, stejné jako na webu NaZemi (CSS
proměnná `--color-sky`). První verze s hnědým textem na krémovém pozadí
(`#FFFAF3`) byla v administraci špatně čitelná; současné barvy mají kontrast
17:1 u textu, 8:1 u sekundárního textu a 9:1 u hnědé.

Textové odkazy jsou zelené: text tmavou variantou zelené z webu NaZemi
(`link`, `#2F6B0F`, kontrast 6,5:1) a výrazné podtržení jejich původní zelenou
(`linkDecoration`, `#90D750`). Pastelová zelená a oranžová z jejich webu mají
na bílém pozadí kontrast jen 1,7:1, proto se jako barva textu nehodí.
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

První dvě úpravy slouží lokálnímu vývoji proti Firebase emulátorům a v produkci
se nijak neprojeví. Všechny se hodí i verzi Fakt o klimatu, proto jsou vhodné
k nabídnutí do původního repozitáře (u načítání akcí by FoK potřebovala parser
pro svůj web, obecné JSON-LD funguje rovnou).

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

**Načtení nové akce ze stránky na webu** (`src/lib/eventMetadata.ts`,
`fetchEventMetadataAction` v `src/app/admin/(dashboard)/actions.ts`, oddíl
„Načíst ze stránky akce“ v `src/components/admin/EventForm.tsx`). Formulář nové
akce má pole pro adresu stránky akce a tlačítko „Načíst data“, podobně jako
formulář dílu výstupu. Ze stránky kalendáře NaZemi (`https://nazemi.cz/kalendar/…`)
se načte název, datum, začátek a konec, místo a popis; adresa se zároveň uloží
jako odkaz na více informací a do URL slugu se přidá datum, aby se opakované
termíny stejné akce (např. měsíční Toulky) nepřekrývaly. Web NaZemi běží na
CMS Payload a Next.js a záznam akce posílá ve stránce jako strukturovaná data
(začátek a konec v UTC, místo s městem, popis ve formátu Lexical), ze kterých
se údaje čtou; časy se převádějí na místní čas. U jiných webů se použijí
strukturovaná data schema.org Event (JSON-LD), pokud je stránka má, jinak jen
název a popis z meta značek. Důvod: akce NaZemi už jsou zveřejněné v jejich
kalendáři a opisování údajů do AMOS je zbytečná práce s rizikem překlepů.

**Obecnější otázka zpětné vazby** (`src/lib/constants.ts`). První otázka
dotazníku zní „Byl pro Vás čas strávený na této akci dobrou investicí?“ místo
„…na tomto semináři…“, protože NaZemi pořádá i procházky, exkurze, fórum
a dlouhodobé programy. Odpovědi se ukládají pod klíčem otázky (`q1`), takže
změna textu sebraná data neovlivní.

**Zvýrazněné textové odkazy** (`src/app/globals.css`, barvy `link`
a `linkDecoration` v `ORGANIZATION.colors`). Ve verzi Fakt o klimatu mají
textové odkazy stejnou barvu jako nadpisy a tlačítka a podtrhnou se až po
najetí myší, takže se v textu ztrácejí. Jedno pravidlo v globálním CSS dává
odkazům se třídou `text-accent` vlastní barvu a trvalé podtržení. Netýká se
tlačítek (třídy s pozadím nebo rámečkem) ani navigace v hlavičce. Řešení
v CSS místo úprav tříd ve zhruba 40 odkazech drží rozdíl proti verzi Fakt
o klimatu v jednom souboru. Kdyby se úprava přebírala do verze Fakt
o klimatu, je potřeba doplnit `link` a `linkDecoration` i do jejich
konfigurace barev, jinak build skončí chybou.

**Vizuál podle webu NaZemi** (`src/app/globals.css`, barva `panel`
v `ORGANIZATION.colors`). Samotné barvy nestačily, AMOS měl jiný vizuální
jazyk než web NaZemi (bílé zaoblené karty se stíny). Pravidla na konci
globálního CSS dávají hlavičce mátové pozadí a hnědou linku, kartám hnědou
linku bez stínu a se ostrými rohy, nadpisům oddílů formuláře podobu štítku,
tlačítkům tvar pilulky a nadpisům menší tučnost. Vnitřní plochy v bílých
kartách mají teplý světlý odstín `panel` (`#F2EFEC`), protože mátová by
s bílou splývala. Pravidla navazují na existující třídy Tailwindu, takže se
nemění žádná komponenta. Stejná pravidla platí i pro veřejné stránky
(úvodní stránka, formulář přihlášky, zpětná vazba, odhlášení).

**Úvodní blok stránky akce** (`src/app/akce/[slug]/page.tsx`). Jediná úprava
vzhledu, která mění strukturu stránky: místo nadpisu a bílé karty s údaji má
stránka akce tmavě hnědý blok s druhem akce, názvem, termínem, místem
a lektory, jako stránky akcí na webu NaZemi. Popis akce následuje pod ním
volně jako text, bez karty. Komponenta `MetaItem` nahrazena `HeroItem`. Při
přebírání oprav z verze Fakt o klimatu se v tomto souboru dají čekat konflikty.

**Samostatné díly obsahu bez ručního uzavírání** (`src/lib/zpp.ts`
`needsManualCompletion`, `src/lib/reporting.ts` `buildPlneni`,
`src/lib/zorPrilohy.ts` `datumKonani`, text na stránce Plnění). Verze Fakt
o klimatu bere každý obsahový výstup jako sérii, která se do 510 172 započítá
až po ručním uzavření běhu. ZPP NaZemi ale počítá každý zpravodaj, příspěvek,
text a webovou stránku jako samostatnou akci (`unitsPerRun: 1`), takže by se
muselo ručně uzavírat 110 běhů. Obsahový výstup s `unitsPerRun: 1` se proto
neuzavírá a každý díl se započítá k datu zveřejnění, s vlastním dosahem
a věkovou skupinou (SDP), v soupisce 510 172 s jedním datem. Výstupy
s `unitsPerRun > 1` a komunita se uzavírají ručně jako dřív, takže pro
konfiguraci Fakt o klimatu se nic nemění. Týká se i metodiky GreenComp
(4.2.0.1): započítá se, jakmile se zadá jako díl.

**Tlačítka na stránce Podklady pro SDP** (`src/app/admin/(dashboard)/sdp/page.tsx`).
Plné tlačítko má Dokument k ZoR, Stáhnout CSV je obrysové, protože pro
NaZemi je hlavním výstupem dokument.

**Výchozí věková skupina ve formulářích** (`src/components/admin/EventForm.tsx`,
`src/components/admin/OutputItemForm.tsx`). Formulář nové akce předvyplnil
věkovou skupinu (RgŠ29) podle prvního typu v seznamu a po změně typu ji
neaktualizoval, takže třeba Generace symbiocén dostala „Produktivní věk“
místo „Mládež“. Formulář dílu ji nepředvyplňoval vůbec. Výběr teď u nové
akce i dílu sleduje typ výstupu (`key` podle typu) a předvyplní jeho
`defaultAgeTargetGroup`. Chyba je i ve verzi Fakt o klimatu, oprava patří
mezi úpravy k převzetí.

**Výchozí texty e-mailů** (`src/lib/constants.ts`). Z potvrzení přihlášky je
vypuštěná věta „Podrobné informace o přístupu na akci zašleme před začátkem
akce“ a v e-mailu náhradníkům „ozveme se vám s informacemi o přístupu“ nahrazuje
„dáme vám vědět e-mailem“. Texty pocházejí z webinářů Fakt o klimatu, NaZemi má
akce prezenční. Týká se jen nově zakládaných akcí, u existujících zůstává text
uložený u akce.

**Upozornění na účastníky bez kontaktu** (`src/lib/checks.ts`). Kontrola ZoR
dřív upozorňovala na každého účastníka bez e-mailu (RoPD bod 20.2, kontakty pro
evaluaci). ŘO ale potvrdil, že kontakt nemusí mít úplně každý, takže upozornění
se zobrazí, až když kontakt chybí u více než poloviny účastníků akce. Hranici
jde změnit na jednom místě v `checks.ts`.

**Testovací data** (`src/lib/demoData.ts`, `src/app/admin/(dashboard)/DemoDataPanel.tsx`,
akce `seedDemoDataAction` a `clearDemoDataAction` v `actions.ts`, panel na
úvodní stránce administrace, pole `demo` v `EventDoc` a `OutputItemDoc`).
Tlačítko „Naplnit testovacími daty“ vytvoří z konfigurace výstupů ukázkové
akce ke všem výstupům typu akce (jedna budoucí s otevřenou přihláškou, ostatní
proběhlé s vymyšlenými účastníky, kteří se na akcích opakují), díly ke všem
obsahovým výstupům, zpětnou vazbu a několik typických chyb pro Kontrolu ZoR.
Tlačítko „Smazat testovací data“ odstraní jen záznamy s příznakem `demo`
(registrace a zpětnou vazbu podle akce), ručně zadaná data zůstanou. Panel se
zobrazí jen proti emulátoru nebo s `DEMO_DATA_ENABLED=true` a server to hlídá
i v akcích. Je určený pro vyzkoušení testovací instance NaZemi a po
vyzkoušení se vypne (TODO.md).

**Název administrace** (`src/app/admin/(dashboard)/layout.tsx`,
`src/app/admin/login/page.tsx`): „AMOS – administrace OPJAK“ místo
„Administrace akcí“.

**Horní menu administrace** (`src/app/admin/(dashboard)/AdminNav.tsx`, úprava
`layout.tsx`, styly `.admin-nav` v `globals.css`). Odkazy menu jsou v nové
klientské komponentě, která podle adresy označí aktuální sekci
(`aria-current="page"`, tmavý tučný text se silnou linkou jako v menu webu
NaZemi). Přílohy ZoR (`/admin/zor/...`) patří pod Kontrolu ZoR, detail akce
pod Akce. Ostatní odkazy jsou podtržené jako odkazy v textu. E-mail
přihlášeného a Odhlásit odděluje svislá čára.

**Favicon administrace** (`src/app/admin/layout.tsx`,
`public/logo-icon-nazemi-admin.svg`). Administrace má inverzní ikonu (hnědý
symbol na světlém pozadí), aby se v prohlížeči odlišila od veřejných stránek.
Nový soubor layoutu jen nastavuje ikonu, ve verzi Fakt o klimatu neexistuje.

**Odkazy na Facebook a Instagram u dílů výstupů** (`src/lib/outputMetadata.ts`).
Tyto sítě vracejí nepřihlášeným automatickým požadavkům chybu, takže tlačítko
pro načtení dat dřív končilo hláškou „HTTP 400“. Teď se u nich stránka vůbec
nestahuje a admin dostane srozumitelnou hlášku, že údaje má vyplnit ručně.
Automatické načítání by šlo jen přes Graph API Mety s přístupovým tokenem
(viz TODO.md). Navíc když stránka nevrátí název, popis, datum ani autora
(`fetchOutputMetadataAction` v `src/app/admin/(dashboard)/actions.ts`),
zobrazí se hláška místo dřívějšího ticha.

**Výchozí období na Indikátorech, SDP a Kontrole ZoR**
(`src/lib/reportingData.ts`, `src/components/admin/PeriodForm.tsx`). Do 60 dnů
po konci sledovaného období ZoR se tyto stránky bez zadaných dat otevírají na
právě skončeném období, protože za něj se v té době připravuje zpráva
o realizaci. Nad formulářem je to vysvětleno a probíhající období jde vybrat
v nabídce. Mimo tuto lhůtu se chovají jako dřív. Text upozornění jen uvádí,
kdy období skončilo, protože AMOS neví, jestli už byla zpráva odevzdána.

**Texty jen k funkcím, které projekt má** (`src/lib/zpp.ts`:
`PROJECT_HAS_SERIES`, `PROJECT_HAS_COMMUNITY`, `PROJECT_HAS_MEDIA`). Vysvětlivky
o sériích, uzavírání běhů, komunitě, videích a délce záznamů se na Plnění,
Indikátorech, SDP, v dokumentu k ZoR a ve formuláři dílu zobrazí jen tehdy,
když je projekt v konfiguraci má. Z textů zmizela i odkazovaná cesta
`src/config`, která adminům nic neříká. Blok pro nahrání docházky ze Zoomu
v detailu akce je jen u online akcí.

**Úvodní věty a stránka Nápověda** (`src/app/admin/(dashboard)/napoveda/page.tsx`,
úvody stránek Akce, Online výstupy, Indikátory, Plnění, SDP a Kontrola ZoR).
Pod každým nadpisem je jedna až dvě věty, k čemu stránka slouží. Nápověda
v menu popisuje postup od založení akce po přílohy ZoR; seznamy výstupů
a kódy indikátorů bere z konfigurace, takže platí i pro jinou organizaci.

**Online výstupy a díly** (menu, stránky `vystupy`, `OutputItemsTable.tsx`).
Sekce Výstupy se jmenuje Online výstupy (výstupy s účastníky jsou v Akcích),
nový záznam je „díl“ a data v tabulce jsou v českém formátu.

**Popisky ve formuláři akce** (`src/components/admin/EventForm.tsx`). Pole pro
slug se jmenuje „URL přihlášky na webu“, nemá hvězdičku a popis ukazuje celé
výsledné URL s tím, že se vyplní samo podle názvu a měnit ho není potřeba
(dřív působil jako povinné pole k vyplnění a pletl se s načtením ze stránky
akce). Hláška o obsazeném slugu mluví o URL přihlášky. U „Akce již naplněna“ je vysvětleno použití pro akce bez vlastní
registrace (festival, škola) s doplněním účastníků z prezenční listiny,
obrázek pro sdílení má srozumitelný název a popis.

**Záhlaví administrace** (`src/app/admin/(dashboard)/layout.tsx`). Název
a menu se při delším menu zalomí pod sebe a nesplývají.

**Testovací data: délka vícedenních programů** (`src/lib/demoData.ts`).
Program do 3 dnů (Inspirační fórum) se vytvoří v po sobě jdoucích dnech, delší
programy (série víkendů) se dál rozloží do několika týdnů. Počet dnů se čte
z rozsahu výstupu v konfiguraci.

**Obrázek pro sdílení při načtení akce ze stránky** (`src/lib/eventMetadata.ts`,
`EventForm.tsx`). „Načíst data“ doplní i obrázek pro náhled při sdílení
z og:image stránky (u kalendáře NaZemi je to obrázek akce), případně
z obrázku ve strukturovaných datech schema.org Event. Relativní adresy se
převedou na absolutní, vyplněné pole se nepřepíše.

**Drobné texty.** Výchozí potvrzovací e-mail končí „ať můžeme uvolnit místo
náhradnictvu“ (`src/lib/constants.ts`; platí pro nově založené akce, uložené
texty akcí se nemění). Na stránce SDP je u Dokumentu k ZoR doplněno, že slouží
k přiložení k ZoR. Nápověda zmiňuje QR kód s odkazem na dotazník zpětné vazby
pro projekci na akci.

**Ukončení lokálního vývoje** (`scripts/dev-local.sh`). Emulátory běží ve
vlastní skupině procesů a při ukončení skriptu (Ctrl+C i SIGTERM) dostanou
jediný SIGINT, takže data spolehlivě uloží do `.emulator-data/`. Dřív Ctrl+C
zasáhl i Firestore emulátor dřív, než se data uložila, nebo emulátory dostaly
dva signály a skončily bez uložení. Oprava je i ve větvi pro Fakta o klimatu.

**Oprava textu u „Akce již naplněna“** (`EventForm.tsx`, Nápověda). Text
tvrdil, že se akce nenabízí na webu. Ve skutečnosti zůstane v seznamu akcí
jako naplněná, jen se na ni nedá přihlásit.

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
