import { listEvents } from "@/lib/events";
import { listOutputItems } from "@/lib/outputs";
import { buildSdpReport, formatIskpNumber, type SdpRow } from "@/lib/sdp";

export const dynamic = "force-dynamic";

export const metadata = { title: "SDP (ISKP21+) – Administrace" };

export default async function SdpPage() {
  const [events, outputs] = await Promise.all([listEvents(), listOutputItems()]);
  const report = buildSdpReport(events, outputs);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-dark">Podklady pro SDP (ISKP21+)</h1>
          <p className="mt-1 text-sm text-muted">
            Souhrn za všechny evidované akce a výstupy – pro ruční přepis do Specifických
            datových položek OPJAK_RgŠ27–RgŠ30 ve Zprávě o realizaci.
          </p>
        </div>
        <a
          href="/admin/sdp/csv"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
        >
          Stáhnout CSV
        </a>
      </div>

      <SdpGuide />

      <DocumentForm />

      {report.missingAgeGroup > 0 ? (
        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {report.missingAgeGroup} akcí/výstupů nemá vyplněnou cílovou věkovou skupinu (RgŠ29) –
          doplňte ji úpravou dané akce/výstupu, jinak nejsou v součtech RgŠ29 níže zahrnuty.
        </div>
      ) : null}

      <SdpSection
        title="OPJAK_RgŠ27 – Téma akcí občanského vzdělávání"
        rows={report.topics}
      />
      <SdpSection
        title="OPJAK_RgŠ28 – Typ osvětové akce občanského vzdělávání"
        rows={report.kinds}
      />

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">
          OPJAK_RgŠ29 – Zaměření dle věku cílové skupiny
        </h2>
        <p className="mb-2 text-xs text-muted">
          Do pole „Číslo" se v ISKP zapisuje procento akcí/výstupů zaměřených na danou kategorii
          (ne jejich počet).
        </p>
        <div className="overflow-hidden rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Číselník</th>
                <th className="px-4 py-3 font-medium">Číslo (%) – k zápisu do ISKP</th>
                <th className="px-4 py-3 font-medium">Počet akcí/výstupů</th>
              </tr>
            </thead>
            <tbody>
              {report.ageGroups.map((row) => (
                <tr key={row.name} className="border-b border-black/5 last:border-0">
                  <td className="px-4 py-2">{row.name}</td>
                  <td className="px-4 py-2 font-bold text-dark">{formatIskpNumber(row.percent)}</td>
                  <td className="px-4 py-2 text-muted">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">
          OPJAK_RgŠ30 – Způsob komunikace s cílovou skupinou
        </h2>
        <p className="mb-2 text-xs text-muted">
          Do pole „Číslo" se v ISKP zapisuje počet interakcí (u akcí počet účastníků dle
          prezenční listiny, u výstupů součet dosahu po platformách) – ne počet akcí/výstupů.
        </p>
        <div className="overflow-hidden rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Číselník</th>
                <th className="px-4 py-3 font-medium">Číslo (interakce) – k zápisu do ISKP</th>
                <th className="px-4 py-3 font-medium">Počet akcí/výstupů</th>
              </tr>
            </thead>
            <tbody>
              {report.channels.map((row) => (
                <tr key={row.name} className="border-b border-black/5 last:border-0">
                  <td className="px-4 py-2">{row.name}</td>
                  <td className="px-4 py-2 font-bold text-dark">{formatIskpNumber(row.reach)}</td>
                  <td className="px-4 py-2 text-muted">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function DocumentForm() {
  return (
    <form
      action="/admin/sdp/dokument"
      method="get"
      className="rounded-xl bg-white p-4 shadow-sm"
    >
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-dark">
          Sledované období, za které podáváte ZoR
        </legend>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="periodStart">
              Od (volitelné)
            </label>
            <input
              id="periodStart"
              name="periodStart"
              type="date"
              className="rounded-lg border border-black/15 px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <span className="mt-1 block text-xs text-muted">dd.mm.rrrr</span>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="asOf">
              Do *
            </label>
            <input
              id="asOf"
              name="asOf"
              type="date"
              required
              className="rounded-lg border border-black/15 px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <span className="mt-1 block text-xs text-muted">dd.mm.rrrr</span>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
          >
            Vygenerovat dokument k ZoR
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">
          „Do" je povinné – kumulativní čísla se počítají za celou dobu realizace projektu do
          tohoto data. Vyplňte i „od", pokud chcete v dokumentu navíc vidět přírůstek jen za toto
          období (jinak se zobrazí jen celkový kumulativní stav).
        </p>
      </fieldset>
    </form>
  );
}

function SdpGuide() {
  return (
    <details className="rounded-xl bg-white p-4 shadow-sm open:pb-5">
      <summary className="cursor-pointer text-sm font-bold text-dark">
        Jak tato čísla přepsat do ISKP21+
      </summary>
      <div className="mt-3 space-y-3 text-sm text-ink">
        <p>
          Ve Zprávě o realizaci otevřete záložku Specifické datové položky a klikněte na{" "}
          <strong>„Vykázat změnu/přírůstek"</strong>. Číselné hodnoty SDP se dle Pravidel pro
          žadatele a příjemce vykazují <strong>kumulativně za celou dobu realizace projektu</strong>{" "}
          – do pole „Číslo" proto vždy přepište aktuální hodnotu z tabulek níže, i když jste
          už něco vykazovali v minulé ZoR (nejde o přírůstek jen za toto období).
        </p>
        <p>
          Ke každému řádku tabulky níže dohledejte v ISKP odpovídající záznam podle sloupců{" "}
          <strong>Kód</strong> a <strong>Číselník</strong> (např. OPJAK_RgŠ28 / Workshopy), otevřete
          ho přes nabídku „…" → detail a v sekci „Další informace" vyplňte:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Číslo</strong> – hodnota ze sloupce „Číslo – k zápisu do ISKP" v tabulce níže.
            U RgŠ27 a RgŠ28 jde o počet akcí/výstupů, u RgŠ29 o procento a u RgŠ30 o počet
            interakcí – nejde tedy vždy o stejný typ čísla jako v ostatních tabulkách.
          </li>
          <li>
            <strong>Text</strong> – vyplňte, jen pokud je Číselník „Jiné - upřesněte" (přepište
            přesně text ze sloupce „Text"); u ostatních variant nechte pole prázdné/proškrtnuté,
            jak popisuje nápověda přímo u daného SDP záznamu v ISKP.
          </li>
        </ul>
        <p>Uložte zaškrtnutím a pokračujte dalším řádkem. Konkrétně:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>RgŠ27 a RgŠ28</strong> – pro každý řádek s nenulovým počtem najděte SDP se
            stejnou hodnotou Číselníku a vyplňte Číslo.
          </li>
          <li>
            <strong>RgŠ29</strong> – vyplňte všechny 4 kategorie číselníku (i s hodnotou 0,00, pokud
            do ní žádná akce/výstup nespadá) procentem z tabulky.
          </li>
          <li>
            <strong>RgŠ30</strong> – vyplňte jen kanály, které se v tabulce reálně objevují, počtem
            interakcí (ne počtem akcí/výstupů).
          </li>
        </ul>
        <p className="text-xs text-muted">
          Přesné znění nápovědy „Popis CZ" jsme si ověřili přímo v ISKP jen u RgŠ28 (viz citace
          výše) – u RgŠ27/29/30 doporučujeme si ho pro jistotu zkontrolovat přímo u daného SDP
          záznamu, formulář může mít drobně odlišné pokyny.
        </p>
      </div>
    </details>
  );
}

function SdpSection({ title, rows }: { title: string; rows: SdpRow[] }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">{title}</h2>
      {rows.length === 0 ? (
        <p className="rounded-lg bg-white p-4 text-sm text-muted">Zatím žádná data.</p>
      ) : (
        <div className="overflow-hidden rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Číselník</th>
                <th className="px-4 py-3 font-medium">Číslo – k zápisu do ISKP</th>
                <th className="px-4 py-3 font-medium">Text</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name} className="border-b border-black/5 last:border-0">
                  <td className="px-4 py-2">{row.name}</td>
                  <td className="px-4 py-2 font-bold text-dark">{formatIskpNumber(row.count)}</td>
                  <td className="px-4 py-2">{row.text ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
