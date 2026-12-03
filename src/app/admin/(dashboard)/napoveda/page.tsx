import Link from "next/link";
import { indicator } from "@/config/projekt";
import { OUTPUTS, PROJECT_HAS_SERIES } from "@/lib/zpp";

// NaZemi: stručná nápověda k administraci pro lidi, kteří znají projekt, ale
// ne AMOS. Texty se řídí konfigurací projektu (indikátory, výstupy).
export default function HelpPage() {
  const akceOutputs = OUTPUTS.filter((o) => o.kind === "akce");
  const obsahOutputs = OUTPUTS.filter((o) => o.kind === "obsah");
  const akce = indicator("akce");
  const osoby = indicator("osoby");

  return (
    <div className="max-w-3xl space-y-8 text-ink">
      <div>
        <h1 className="text-2xl font-bold text-dark">Nápověda</h1>
        <p className="mt-1 text-sm text-muted">
          AMOS eviduje akce a online výstupy projektu a z nich počítá indikátory, podklady pro
          specifické datové položky (SDP) a přílohy zprávy o realizaci (ZoR). Co se zadá
          správně průběžně, není potřeba před zprávou dohledávat.
        </p>
      </div>

      <Section title="Co se kam zadává">
        <p>
          <strong>Akce</strong> jsou výstupy s účastníky: {akceOutputs.map((o) => o.shortLabel).join(", ")}.
          Každá realizace je jedna akce v AMOS{PROJECT_HAS_SERIES ? ", u sérií jeden díl série" : ""}.
        </p>
        {obsahOutputs.length > 0 ? (
          <p>
            <strong>Online výstupy</strong> nemají účastníky:{" "}
            {obsahOutputs.map((o) => o.shortLabel).join(", ")}. Každý kus (jeden zpravodaj, jeden
            příspěvek, jeden text…) se zadá jako díl s odkazem, datem zveřejnění a dosahem.
          </p>
        ) : null}
        <p>
          Typ akce nebo dílu určuje, ke kterému výstupu ze Základních parametrů projektu (ZPP) se
          počítá. Podle něj se doplní číslo výstupu na prezenční listinu, téma a typ akce do SDP
          a hlídá se rozsah podle ZPP.
        </p>
      </Section>

      <Section title="Před akcí">
        <p>
          Na stránce <Link href="/admin" className="text-accent hover:underline">Akce</Link> založte
          novou akci. Pokud už je akce v kalendáři na webu, vložte odkaz do pole „Načíst ze stránky
          akce“ a formulář se předvyplní. Zkontrolujte hlavně typ akce, datum, čas začátku a konce
          (řídicí orgán porovnává délku akce se ZPP) a cílovou věkovou skupinu.
        </p>
        <p>
          Akce dostane veřejnou stránku s přihláškou, odkaz najdete v detailu akce. Přihlášeným
          přijde potvrzení e-mailem s odkazem pro odhlášení. Když se kapacita naplní, další se
          zapisují jako náhradníci a po odhlášení někoho postupují automaticky. Z detailu akce lze
          přihlášeným poslat hromadný e-mail.
        </p>
        <p>
          U akce, kam se lidé nepřihlašují přes AMOS (festival, škola, akce jiného pořadatele),
          zaškrtněte „Akce již naplněna“. Přihlásit se pak nejde (akce zůstane v seznamu na webu
          jako naplněná) a účastníky doplníte po akci z prezenční listiny.
        </p>
      </Section>

      <Section title="Na akci a po ní">
        <p>
          V detailu akce vytiskněte <strong>prezenční listinu</strong> (se jmény přihlášených),
          nebo prázdnou listinu pro akce bez registrace. U vícedenních programů se listina vede na
          každém setkání zvlášť.
        </p>
        <p>
          Po akci doplňte lidi, kteří přišli bez přihlášky, tlačítkem „Hromadné přidání účastníků“
          a v editaci akce zadejte <strong>počet podpisů</strong> na listině. Počet musí sedět
          s počtem účastníků v AMOS. Lidé, kteří se přihlásili a nepřišli, se v detailu akce
          přepnou na neúčastníky, aby se nepočítali do indikátorů.
        </p>
        <p>
          Nakonec pošlete účastníkům dotazník zpětné vazby tlačítkem v detailu akce. Odkaz na
          dotazník je možné zobrazit i jako QR kód, například pro projekci na semináři; najdete
          ho v detailu akce. Odpovědi najdete u akce pod odkazem Zpětná vazba.
        </p>
      </Section>

      {obsahOutputs.length > 0 ? (
        <Section title="Průběžně: online výstupy">
          <p>
            Na stránce{" "}
            <Link href="/admin/vystupy" className="text-accent hover:underline">
              Online výstupy
            </Link>{" "}
            přidejte každý zveřejněný kus jako díl. Vložte odkaz a zkuste „Načíst data“, pak
            doplňte, co chybí. Dosah zapište po platformách (například počet otevření zpravodaje,
            dosah příspěvku, zobrazení stránky) a pokud možno vždy stejnou metrikou, protože ji
            je potřeba uvést i ve zprávě o realizaci.
          </p>
        </Section>
      ) : null}

      <Section title="Před zprávou o realizaci">
        <p>
          <Link href="/admin/kontrola" className="text-accent hover:underline">Kontrola ZoR</Link>{" "}
          projde akce a díly za sledované období a ukáže chyby (například akci kratší než v ZPP
          nebo nesoulad počtu podpisů) a upozornění (chybějící věková skupina, dosah…). Po jejich
          opravě tam stáhnete povinné přílohy: Soupisku k indikátoru {akce.code} a Přehled
          účastníků k indikátoru {osoby.code}. V prvních týdnech po konci období se stránky
          otevírají na právě skončeném období.
        </p>
        <p>
          <Link href="/admin/indikatory" className="text-accent hover:underline">Indikátory</Link>{" "}
          ukazují hodnoty {akce.code} (počet osvětových akcí) a {osoby.code} (počet různých osob)
          za období i od začátku projektu.{" "}
          <Link href="/admin/sdp" className="text-accent hover:underline">SDP</Link> obsahuje čísla
          k přepisu do specifických datových položek RgŠ27–30 v ISKP21+ i s návodem.{" "}
          <Link href="/admin/plneni" className="text-accent hover:underline">Plnění</Link> ukazuje,
          kolik realizací jednotlivých výstupů ze ZPP už proběhlo, a stav příkladů dobré praxe.
        </p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 text-sm leading-relaxed">
      <h2 className="text-lg font-semibold text-dark">{title}</h2>
      {children}
    </section>
  );
}
