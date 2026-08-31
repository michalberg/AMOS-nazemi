# Changelog

Přehled uživatelsky viditelných změn v systému. Řazeno od nejnovějších.

## 2026-08-31

- **Nová sekce Výstupy** (`/admin/vystupy`) pro evidenci obsahových sérií projektu
  OP JAK bez účastníků – grafické explainery (4.1.2.1), video explainery (4.1.2.2)
  a podcastová série (4.1.0.1). Jeden formulář jako u akcí: nahoře URL s tlačítkem
  „Načíst data", které se pokusí automaticky vyplnit název, popis, autora a datum
  ze stránky (faktaoklimatu.cz/explainery, 2050podcast.cz/epizody, YouTube).
  Kontrola duplicitní URL s možností přepsat existující záznam. Přehled ukazuje
  tři bloky s postupem plnění cíle (10/10/25 dílů).
- Na **Indikátory** přibyla sekce Výstupy se stejnými cíli a progress bary.
- Oprava: progress bary na Indikátorech přestaly být barevně vidět (chybějící
  třídy v Tailwind konfiguraci po přesunu sdílené funkce do `src/lib`).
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
