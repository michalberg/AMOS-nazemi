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
jsou převzaté z webu nazemi.cz (`logo-nazemi.svg` převedené do PNG), barvy
z jeho stylu: hnědá barva loga `#534741` pro text a tmavé plochy, fialová
`#44337E` pro nadpisy, tlačítka a odkazy a světlé pozadí `#FFFAF3`. Písmo zůstává
Inter, které používá i web NaZemi.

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

Zatím žádné. Instance se od verze Fakt o klimatu liší jen konfigurací, logy
a dokumentací, takže opravy z původního repozitáře jdou přebírat bez konfliktů
v kódu. Každá budoucí úprava kódu se sem zapíše i s důvodem, a pokud se hodí
i jiným organizacím, nabídne se do původního repozitáře.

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
`.firebaserc` a úvod `README.md`. V konfiguraci se vždy ponechají hodnoty NaZemi
a převezmou se jen nová pole nebo změněná struktura. Po sloučení je potřeba
spustit `npm run build`: kontrola konfigurace upozorní, pokud nové pole chybí
nebo nesedí součet četností s indikátorem 510 172.
