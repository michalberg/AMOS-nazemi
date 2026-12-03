import { PROJECT_NAME, PROJECT_REG_NUMBER } from "@/lib/constants";
import { loadReportingData, parsePeriod, todayIso } from "@/lib/reportingData";
import { dayBefore } from "@/lib/reporting";
import { buildSdpReport, deltaByName, formatIskpNumber } from "@/lib/sdp";
import { AGE_TARGET_GROUP_LABELS, SDP_TOPIC_LABELS } from "@/lib/types";
import { formatCzechDate } from "@/components/admin/PeriodForm";
import PrintButton from "./PrintButton";
import { PROJECT_HAS_SERIES } from "@/lib/zpp";

export const dynamic = "force-dynamic";

export const metadata = { title: "Podklady k SDP – dokument" };

export default async function SdpDocumentPage({
  searchParams,
}: {
  searchParams: { od?: string; do?: string };
}) {
  // SDP se vykazují kumulativně – výchozí období je od začátku projektu do dneška.
  const { from, to } = parsePeriod(searchParams, { defaultFromStart: true });
  const data = await loadReportingData();
  const report = buildSdpReport(data, to);
  const prev = from ? buildSdpReport(data, dayBefore(from)) : null;
  const showDelta = !!from;

  const topics = deltaByName(report.topics, prev?.topics ?? null, (r) => r.count);
  const kinds = deltaByName(report.kinds, prev?.kinds ?? null, (r) => r.count);
  const ages = deltaByName(report.ageGroups, prev?.ageGroups ?? null, (r) => r.percent);
  const channels = deltaByName(report.channels, prev?.channels ?? null, (r) => r.reach);

  return (
    <>
      <style>{`
        @media print {
          header, .no-print { display: none !important; }
          main { max-width: none !important; padding: 0 !important; }
          @page { size: A4; margin: 14mm; }
        }
        .doc table { border-collapse: collapse; width: 100%; }
        .doc th, .doc td { border: 1px solid #ccc; padding: 4px 8px; text-align: left; vertical-align: top; }
        .doc thead th { background: #f2f2f2; }
      `}</style>

      <div className="no-print mb-4 flex items-center justify-between">
        <a href="/admin/sdp" className="text-sm text-accent hover:underline">
          ← Zpět na přehled SDP
        </a>
        <PrintButton />
      </div>

      <div className="doc mx-auto max-w-[900px] space-y-6 bg-white p-6 text-sm text-ink">
        <div>
          <h1 className="text-xl font-bold text-dark">Podklady pro vykázání SDP (ISKP21+)</h1>
          <p className="mt-1">
            <strong>{PROJECT_NAME}</strong>
            <br />
            Registrační číslo projektu: {PROJECT_REG_NUMBER}
          </p>
          <p className="mt-2">
            Kumulativní stav ke dni <strong>{formatCzechDate(to)}</strong>
            {from ? (
              <>
                {" "}
                (sledované období {formatCzechDate(from)} – {formatCzechDate(to)}, přírůstek oproti
                stavu před jeho začátkem)
              </>
            ) : null}
          </p>
          <p className="text-xs text-muted">Dokument vygenerován {formatCzechDate(todayIso())}.</p>
        </div>

        <p className="rounded-lg bg-surface p-3 text-xs text-muted">
          SDP se vykazují kumulativně. RgŠ27, RgŠ28 a RgŠ29 jsou vázané na indikátor 510 172 Počet
          osvětových akcí, proto zahrnují jen akce v něm vykázané:{" "}
          {PROJECT_HAS_SERIES
            ? "samostatné akce k datu konání a série jako jednu akci po jejich dokončení."
            : "akce k datu konání a díly online výstupů k datu zveřejnění."}{" "}
          Cena u RgŠ27 je odhadovaný počet osob, na
          které měly akce dopad (unikátní účastníci, u online obsahu dosah). RgŠ30 je vázaná na
          aktivitu a vykazuje se průběžně ze všech akcí a dílů, metrika je uvedena u každého řádku.
        </p>

        <section>
          <h2 className="mb-2 text-base font-bold text-dark">OPJAK_RgŠ27 – Téma akcí občanského vzdělávání</h2>
          <table>
            <thead>
              <tr>
                <th>Číselník</th>
                <th>Číslo</th>
                <th>Cena/Sazba</th>
                {showDelta ? <th>Přírůstek</th> : null}
                <th>Text</th>
              </tr>
            </thead>
            <tbody>
              {topics.map((r) => (
                <tr key={r.name}>
                  <td>{r.name}</td>
                  <td><strong>{formatIskpNumber(r.count)}</strong></td>
                  <td><strong>{formatIskpNumber(r.price)}</strong></td>
                  {showDelta ? <td>{signed(r.delta)}</td> : null}
                  <td>{r.text ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="mb-2 text-base font-bold text-dark">OPJAK_RgŠ28 – Typ osvětové akce občanského vzdělávání</h2>
          <table>
            <thead>
              <tr>
                <th>Číselník</th>
                <th>Číslo</th>
                {showDelta ? <th>Přírůstek</th> : null}
                <th>Text</th>
              </tr>
            </thead>
            <tbody>
              {kinds.map((r) => (
                <tr key={r.name + (r.text ?? "")}>
                  <td>{r.name}</td>
                  <td><strong>{formatIskpNumber(r.count)}</strong></td>
                  {showDelta ? <td>{signed(r.delta)}</td> : null}
                  <td>{r.text ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="mb-2 text-base font-bold text-dark">OPJAK_RgŠ29 – Zaměření dle věku cílové skupiny</h2>
          <table>
            <thead>
              <tr>
                <th>Číselník</th>
                <th>Číslo (%)</th>
                {showDelta ? <th>Přírůstek (p. b.)</th> : null}
                <th>Počet akcí</th>
              </tr>
            </thead>
            <tbody>
              {ages.map((r) => (
                <tr key={r.name}>
                  <td>{r.name}</td>
                  <td><strong>{formatIskpNumber(r.percent)}</strong></td>
                  {showDelta ? <td>{signed(r.delta)}</td> : null}
                  <td>{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="mb-2 text-base font-bold text-dark">OPJAK_RgŠ30 – Způsob komunikace s cílovou skupinou</h2>
          <table>
            <thead>
              <tr>
                <th>Číselník</th>
                <th>Číslo (interakce)</th>
                {showDelta ? <th>Přírůstek</th> : null}
                <th>Zvolená metrika</th>
              </tr>
            </thead>
            <tbody>
              {channels.map((r) => (
                <tr key={r.name}>
                  <td>{r.text ? `${r.name}: ${r.text}` : r.name}</td>
                  <td><strong>{formatIskpNumber(r.reach)}</strong></td>
                  {showDelta ? <td>{signed(r.delta)}</td> : null}
                  <td>{r.metric}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="mb-2 text-base font-bold text-dark">Podklad pro RgŠ27–29 – osvětové akce (indikátor 510 172)</h2>
          <table>
            <thead>
              <tr>
                <th>Číslo výstupu</th>
                <th>Akce</th>
                <th>Konání / dokončení</th>
                <th>Dílčích akcí</th>
                <th>RgŠ27</th>
                <th>RgŠ29</th>
                <th>Cena</th>
              </tr>
            </thead>
            <tbody>
              {report.akce.map((a) => (
                <tr key={a.key}>
                  <td>{a.output.code}</td>
                  <td>{a.title}</td>
                  <td>
                    {a.firstDate && a.firstDate !== a.date
                      ? `${formatCzechDate(a.firstDate)} – ${formatCzechDate(a.date)}`
                      : formatCzechDate(a.date)}
                  </td>
                  <td>{a.units}</td>
                  <td>{a.output.topics.map((t) => SDP_TOPIC_LABELS[t]).join("; ")}</td>
                  <td>{AGE_TARGET_GROUP_LABELS[a.ageGroup]}</td>
                  <td>{a.output.kind === "obsah" ? a.reach : a.persons}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="mb-2 text-base font-bold text-dark">Podklad pro RgŠ30 – jednotlivé akce a díly</h2>
          <table>
            <thead>
              <tr>
                <th>Datum</th>
                <th>Název</th>
                <th>Výstup</th>
                <th>RgŠ30</th>
                <th>Interakce</th>
                <th>Zdroj dat</th>
              </tr>
            </thead>
            <tbody>
              {report.units.map((u, i) => (
                <tr key={i}>
                  <td>{formatCzechDate(u.date)}</td>
                  <td>{u.name}</td>
                  <td>{u.outputCode}</td>
                  <td>{u.channel}</td>
                  <td>{u.interactions}</td>
                  <td>{u.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted">
            U akcí je v podkladu počet účastníků jednotlivé akce; součet v tabulce RgŠ30 počítá
            unikátní osoby, proto může být nižší než součet řádků.
          </p>
        </section>
      </div>
    </>
  );
}

function signed(n: number | null): string {
  if (n === null) return "-";
  return `${n > 0 ? "+" : ""}${formatIskpNumber(n)}`;
}
