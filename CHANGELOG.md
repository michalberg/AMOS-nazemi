# Changelog

Přehled uživatelsky viditelných změn v systému. Řazeno od nejnovějších.

## 2026-11-10

- **Náhradníci postupují automaticky**: když se před akcí uvolní místo (odhlášení,
  zvýšení kapacity), dostane ho první náhradník v pořadí a přijde mu e-mail.
  Nově přihlášení se řadí za čekající náhradníky. Akce v režimu „pouze
  náhradníci“ zůstávají na ručním výběru.
- **Odhlášení jde jen do začátku akce**, aby se z indikátorů a příloh ZoR
  neztratila doložená účast.
- **Kontrola ZoR** nově upozorní na účastníky z reportu docházky s neověřenou
  věkovou kategorií (v detailu akce označeni „neověřeno“) a na e-mail použitý
  u více různých jmen.
- **525 105**: lidé se sdíleným e-mailem (pár, rodina) se počítají zvlášť;
  účastníci vícedenní akce se počítají k datu jejího konce, stejně jako akce.
  Konec sledovaného období může být nejpozději dnešek.
- **Bezpečnost**: do administrace pustí jen přihlášení přes Google s ověřeným
  e-mailem, odhlášení zneplatní session; veřejné formuláře mají navíc celkový
  limit a limit na e-mail; texty z formulářů se do Slacku posílají escapované;
  odkazy u akcí musí být http(s); aktualizované závislosti.
- **Newsletter**: bez nastaveného Ecomailu se souhlas na formulářích nenabízí;
  kdo se z newsletteru dřív odhlásil, není znovu přihlášen.
- **Report docházky ze Zoomu** zvládne i americký formát data a času.
- **Menu administrace**: Výstupy jsou před Indikátory; projekt bez obsahových
  výstupů sekci Výstupy nemá.
- **Přenositelnost**: barvy, ikona webu a věta o záznamech webinářů jsou
  v konfiguraci, `deploy.sh` bere projekt z `.firebaserc`, `.env.local.example`
  má obecné hodnoty, funguje `npm run lint`, aplikace běží na Node.js 22.
- **SDP**: výchozí sledované období je od začátku projektu do dneška.
- **Kontrola ZoR**: u osob evidovaných dvakrát (např. s osobním a pracovním
  e-mailem) se zobrazí všechny záznamy s odkazem do akce a tlačítko pro
  sjednocení na jeden e-mail. Chybějící příklad dobré praxe se už nehlásí jako
  chyba, protože není součástí ZoR. Text o docházce zmiňuje report „například
  ze Zoomu“.
- **Prázdná prezenční listina**: užší sloupec věku, víc místa pro e-mail.
- **Harmonogram ZoR**: stačí zadat začátek projektu a délku období, konec
  prvního období je nepovinný.
- **README** přepsané pro nové uživatele: základní pojmy, popis sekcí, jak se
  počítají čísla do ZoR, postup práce a návod nasazení pro jinou organizaci,
  který začíná seznamem toho, co je potřeba mít nebo zřídit.

## 2026-11-09

- **Indikátory a SDP počítají jen akce OP JAK.** Akce s vypnutým příznakem
  OP JAK se dřív chybně započítávaly do indikátorů i SDP.
- **Výstupy podle ZPP v konfiguraci** (`src/config/projekt.ts`): čísla,
  četnosti, počty dílů v sérii, rozsah, forma a mapování na SDP. Typ akce
  a „Druh a číslo výstupu“ jsou nově jeden číselník.
- **Nová stránka Plnění**: stav všech výstupů oproti ZPP s progress bary,
  přiřazení akcí k běhům sérií a ruční uzavření běhu (série se do 510 172
  počítá jako jedna akce až po uzavření), počet členů Discordu k datu.
- **Indikátory a SDP za zvolené období** od–do (přírůstek i kumulativně),
  s rozbalovacím výběrem období ZoR podle harmonogramu. Zobrazují se všechny
  čtyři indikátory. 525 105 počítá každou osobu jednou, v období první účasti.
  SDP RgŠ27–29 se berou jen z akcí započtených do 510 172, RgŠ30 sčítá dosah
  s textem metriky.
- **Nová stránka Kontrola ZoR**: upozorní na nesoulady délky a formy akce se
  ZPP, nesoulad počtu podpisů s účastníky, chybějící docházku a kontakty,
  rozsah a dosah dílů, neuzavřené série a možné duplicitní osoby.
- **Přílohy ZoR**: Soupiska k plnění indikátoru 510 172 a Přehled účastníků
  525 105 se generují vyplněním oficiálních xlsx vzorů.
- **Vícedenní akce** (kurz, akademie) mají datum konce a do 510 172 se
  započítají k němu.
- **Evidence příkladů dobré praxe** (521 005): jeden příklad na výstup ZPP se
  stavem, vlastníkem, odkazy a připomínkami ŘO a s podklady ke zkopírování.
- **Registrace do komunity** na `/klimadiscord`: formulář sbírá jméno, e-mail
  a věkovou kategorii, registrovaní se počítají do 525 105 a po odeslání se
  přesměrují na pozvánku na Discord (odkaz se doplní do konfigurace).
- **Výstupy**: automatické načtení délky dílu (RSS podcastu, YouTube)
  a zhlédnutí, sloupec délky s kontrolou rozsahu podle ZPP. Webová platforma
  je jeden výstup.
- **Prezenční listina** má druhou, prázdnou variantu se sloupcem pro e-mail
  pro akce bez online registrace. World café je prezenční výstup.
- **Potvrzovací e-mail**: „před začátkem akce“, u webinářů odkaz na kanál se
  záznamy.
- **E-maily**: dočasné chyby se opakují, selhání se hlásí do Slacku, hromadné
  rozeslání se při chybě přihlášení k SMTP zastaví a ukáže neodeslané adresy.
  Nové tlačítko „Otestovat odesílání“ v detailu akce.
- **Přenositelnost**: údaje o organizaci a projektu jsou ve dvou
  konfiguračních souborech (`src/config/organizace.ts`, `projekt.ts`), které
  se při buildu automaticky kontrolují.
- Systém se jmenuje **AMOS**.

## 2026-09-25

- **Výstupy**: přehled ukazuje dosah po platformách, opraveno zadávání počtu.

## 2026-09-22

- README s přehledem funkcí a orientačními náklady na provoz, licence
  CC BY 4.0 a kontakt na úvodní stránce.

## 2026-09-18

- **Nová sekce SDP** (`/admin/sdp`): podklady pro specifické datové položky
  OPJAK_RgŠ27–30 v ISKP21+ s přehledem, CSV a tiskovým dokumentem k ZoR.
  U akcí a výstupů přibyla cílová věková skupina (RgŠ29) a dosah po
  platformách (RgŠ30).
- **Výstupy**: nový díl dostane rovnou nabídku platforem dosahu podle typu.

## 2026-08-31

- **Nová sekce Výstupy** (`/admin/vystupy`) pro evidenci obsahových sérií projektu
  OP JAK bez účastníků – grafické explainery (4.1.2.1), video explainery (4.1.2.2)
  a podcastová série (4.1.0.1). Jeden formulář jako u akcí: nahoře URL s tlačítkem
  „Načíst data", které se pokusí automaticky vyplnit název, popis, autora a datum
  ze stránky (faktaoklimatu.cz/explainery, 2050podcast.cz/epizody, YouTube).
  Kontrola duplicitní URL s možností přepsat existující záznam. Přehled ukazuje
  tři bloky s postupem plnění cíle (10/10/25 dílů).
- Na **Indikátory** přibyla sekce Výstupy se stejnými cíli a progress bary.
- **Akce → Druh a číslo výstupu** (pro prezenční listinu): doplněny chybějící
  možnosti „Kurz ochrany klimatu (4.1.0.3)" a „Akademie ochrany klimatu (4.1.0.4)".
- **Akce**: nové interní pole „URL záznamu" u živého nahrávání podcastu a obou
  webinářů – vyplňuje se v adminu, zobrazuje se jen v náhledu akce v adminu
  (nikdy veřejně).
- **Hromadné přihlašování**: e-mail účastníka je nyní nepovinný – umožňuje
  naimportovat prezenční listinu z offline akce bez e-mailů (formát
  „jméno, příjmení, věk"). Účastníci bez e-mailu se dál počítají v indikátorech
  (opakovaná účast se u nich pozná podle jména), hromadné rozesílání e-mailů je
  tiše přeskočí a admin uvidí, kolik jich bylo přeskočeno.

## Starší změny

Viz historie commitů (`git log`) – changelog se vede od 2026-08-31.
