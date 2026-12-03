import { loadReportingData, parsePeriod } from "@/lib/reportingData";
import { dayBefore } from "@/lib/reporting";
import { buildSdpReport, deltaByName, formatIskpNumber } from "@/lib/sdp";
import PeriodForm, { formatCzechDate, periodQuery } from "@/components/admin/PeriodForm";
import { AGE_TARGET_GROUP_LABELS, SDP_TOPIC_LABELS } from "@/lib/types";
import { PROJECT_HAS_COMMUNITY, PROJECT_HAS_SERIES } from "@/lib/zpp";

export const dynamic = "force-dynamic";

export const metadata = { title: "SDP (ISKP21+) – Administrace" };

export default async function SdpPage({
  searchParams,
}: {
  searchParams: { od?: string; do?: string };
}) {
  // SDP se vykazují kumulativně – výchozí období je od začátku projektu do dneška.
  const { from, to, justEnded } = parsePeriod(searchParams, { defaultFromStart: true });
  const data = await loadReportingData();
  const report = buildSdpReport(data, to);
  const prev = from ? buildSdpReport(data, dayBefore(from)) : null;

  const topics = deltaByName(report.topics, prev?.topics ?? null, (r) => r.count);
  const kinds = deltaByName(report.kinds, prev?.kinds ?? null, (r) => r.count);
  const ages = deltaByName(report.ageGroups, prev?.ageGroups ?? null, (r) => r.percent);
  const channels = deltaByName(report.channels, prev?.channels ?? null, (r) => r.reach);
  const q = periodQuery(from, to);
  const showDelta = !!from;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-dark">Podklady pro SDP (ISKP21+)</h1>
          <p className="mt-1 text-sm text-muted">
            Čísla k přepisu do Specifických datových položek OPJAK_RgŠ27–RgŠ30 ve Zprávě
            o realizaci v ISKP21+, kumulativně k {formatCzechDate(to)}. Dokument k ZoR je totéž
            ve formě k tisku nebo uložení do PDF a přiložení k ZoR.
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={`/admin/sdp/dokument?${q}`}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
          >
            Dokument k ZoR
          </a>
          <a
            href={`/admin/sdp/csv?${q}`}
            className="rounded-lg border border-accent px-4 py-2 text-sm font-bold text-accent hover:bg-accent/5"
          >
            Stáhnout CSV
          </a>
        </div>
      </div>

      <PeriodForm
        from={from}
        to={to}
        action="/admin/sdp"
        justEnded={justEnded}
        hint="SDP se do ISKP zapisují vždy kumulativně k datu „do“. Datum „od“ je nepovinné, slouží jen k zobrazení přírůstku za sledované období."
      />

      <SdpGuide />

      <Section
        title="OPJAK_RgŠ27 – Téma akcí občanského vzdělávání"
        note={
          PROJECT_HAS_SERIES || PROJECT_HAS_COMMUNITY
            ? "Počet osvětových akcí započítaných v indikátoru 510 172 (série až po uzavření). Cena = odhadovaný počet osob, na které měly akce dopad: u samostatné akce její účastníci, u série unikátní účastníci série, u online obsahu dosah, u komunity počet členů; za téma se sčítá. Série vedená pod více tématy je započítaná v každém z nich."
            : "Počet osvětových akcí započítaných v indikátoru 510 172. Cena = odhadovaný počet osob, na které měly akce dopad: u akce její účastníci, u online výstupu dosah; za téma se sčítá."
        }
      >
        <Table
          head={["Číselník", "Číslo", "Cena/Sazba", ...(showDelta ? ["Přírůstek"] : []), "Text"]}
          rows={topics.map((r) => [
            r.name,
            <strong key="c">{formatIskpNumber(r.count)}</strong>,
            <strong key="p">{formatIskpNumber(r.price)}</strong>,
            ...(showDelta ? [signed(r.delta)] : []),
            r.text ?? "-",
          ])}
        />
      </Section>

      <Section
        title="OPJAK_RgŠ28 – Typ osvětové akce občanského vzdělávání"
        note="Počet osvětových akcí z indikátoru 510 172 podle typu. Typy, které zatím nemají žádnou akci, se v ISKP vykazují s nulou."
      >
        <Table
          head={["Číselník", "Číslo", ...(showDelta ? ["Přírůstek"] : []), "Text"]}
          rows={kinds.map((r) => [
            r.name,
            <strong key="c">{formatIskpNumber(r.count)}</strong>,
            ...(showDelta ? [signed(r.delta)] : []),
            r.text ?? "-",
          ])}
        />
      </Section>

      <Section
        title="OPJAK_RgŠ29 – Zaměření dle věku cílové skupiny"
        note="Do pole „Číslo“ se zapisuje procento osvětových akcí (z indikátoru 510 172) zaměřených na danou kategorii. Vyplňte všechny 4 kategorie, i s nulou."
      >
        <Table
          head={["Číselník", "Číslo (%)", ...(showDelta ? ["Přírůstek (p. b.)"] : []), "Počet akcí"]}
          rows={ages.map((r) => [
            r.name,
            <strong key="c">{formatIskpNumber(r.percent)}</strong>,
            ...(showDelta ? [signed(r.delta)] : []),
            String(r.count),
          ])}
        />
      </Section>

      <Section
        title="OPJAK_RgŠ30 – Způsob komunikace s cílovou skupinou"
        note={`Vázané na aktivitu: průběžně ze všech akcí a dílů k datu${PROJECT_HAS_SERIES ? ", včetně neuzavřených sérií" : ""}. Do pole „Číslo“ se zapisuje počet interakcí – u akcí součet účastníků jednotlivých akcí (unikátní osoby se počítají jen v indikátoru 525 105). Text metriky ŘO požaduje uvést u každé ZoR (vložte ho do komentáře/vypořádání).`}
      >
        <Table
          head={["Číselník", "Číslo (interakce)", ...(showDelta ? ["Přírůstek"] : []), "Metrika", "Akcí/dílů"]}
          rows={channels.map((r) => [
            r.text ? `${r.name}: ${r.text}` : r.name,
            <strong key="c">{formatIskpNumber(r.reach)}</strong>,
            ...(showDelta ? [signed(r.delta)] : []),
            <span key="m" className="text-xs">
              {r.metric}
            </span>,
            String(r.count),
          ])}
        />
      </Section>

      <Section
        title={`Osvětové akce, ze kterých vychází RgŠ27–29 (${report.akce.length})`}
        note={`Seznam odpovídá indikátoru 510 172 k datu „do“.${PROJECT_HAS_SERIES ? " Neuzavřené série se zde neobjeví – uzavřete je na stránce Plnění výstupů." : ""}`}
      >
        <Table
          head={["Výstup", "Akce", "Započteno k", "Témata", "Věková skupina", "Cena"]}
          rows={report.akce.map((a) => [
            a.output.code,
            a.title,
            formatCzechDate(a.date),
            <span key="t" className="text-xs">
              {a.output.topics.map((t) => SDP_TOPIC_LABELS[t]).join("; ")}
            </span>,
            AGE_TARGET_GROUP_LABELS[a.ageGroup],
            String(a.output.kind === "obsah" ? a.reach : a.persons),
          ])}
        />
      </Section>
    </div>
  );
}

function signed(n: number | null): string {
  if (n === null) return "-";
  return `${n > 0 ? "+" : ""}${formatIskpNumber(n)}`;
}

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-accent">{title}</h2>
      <p className="mb-2 text-xs text-muted">{note}</p>
      {children}
    </section>
  );
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  if (rows.length === 0) {
    return <p className="rounded-lg bg-white p-4 text-sm text-muted">Zatím žádná data.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-black/10 text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i} className="border-b border-black/5 align-top last:border-0">
              {cells.map((c, j) => (
                <td key={j} className="px-4 py-2">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
          <strong>„Vykázat změnu/přírůstek“</strong>. Hodnoty SDP se zapisují{" "}
          <strong>kumulativně</strong> – do pole „Číslo“ vždy přepište stav k datu „do“, ne jen
          přírůstek za období.
        </p>
        <p>
          RgŠ27, 28 a 29 jsou vázané na indikátor 510 172, takže obsahují jen akce, které jsou v
          indikátoru vykázané.
          {PROJECT_HAS_SERIES
            ? " Série (výstup složený z více dílů nebo akcí) se do nich dostane až po uzavření na stránce Plnění výstupů."
            : ""}{" "}
          U RgŠ27 vyplňte i pole
          „Cena/Sazba“. RgŠ30 je vázaná na aktivitu a vykazuje se průběžně; ke každému číslu uveďte
          metriku ze sloupce „Metrika“.
        </p>
        <p>
          Pole „Text“ vyplňte jen u varianty „Jiné - upřesněte“ (přepište text ze sloupce „Text“).
          Varianty číselníku zvolené v žádosti, které zatím nemají žádnou akci, nechte s hodnotou 0.
        </p>
      </div>
    </details>
  );
}
