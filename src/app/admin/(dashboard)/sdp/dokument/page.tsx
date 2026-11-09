import { listOpjakEvents } from "@/lib/events";
import { listOutputItems } from "@/lib/outputs";
import { PROJECT_NAME, PROJECT_REG_NUMBER } from "@/lib/constants";
import {
  buildSdpItemRows,
  buildSdpReport,
  filterBeforeDate,
  filterByAsOfDate,
  formatIskpNumber,
  type SdpAgeRow,
  type SdpChannelRow,
  type SdpItemRow,
  type SdpRow,
} from "@/lib/sdp";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";

export const metadata = { title: "Podklady k SDP – dokument" };

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatCzechDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${Number(d)}. ${Number(m)}. ${y}`;
}

// Spáruje aktuální a předchozí sadu řádků podle "name" a spočítá přírůstek.
function withDelta<T extends { name: string; count: number }>(
  current: T[],
  previous: T[] | null
): (T & { delta: number | null })[] {
  const prevByName = new Map(previous?.map((r) => [r.name, r.count]) ?? []);
  return current.map((r) => ({
    ...r,
    delta: previous ? r.count - (prevByName.get(r.name) ?? 0) : null,
  }));
}

function withPercentDelta(
  current: SdpAgeRow[],
  previous: SdpAgeRow[] | null
): (SdpAgeRow & { delta: number | null })[] {
  const prevByName = new Map(previous?.map((r) => [r.name, r.percent]) ?? []);
  return current.map((r) => ({
    ...r,
    delta: previous ? Math.round((r.percent - (prevByName.get(r.name) ?? 0)) * 100) / 100 : null,
  }));
}

function withReachDelta(
  current: SdpChannelRow[],
  previous: SdpChannelRow[] | null
): (SdpChannelRow & { delta: number | null })[] {
  const prevByName = new Map(previous?.map((r) => [r.name, r.reach]) ?? []);
  return current.map((r) => ({
    ...r,
    delta: previous ? r.reach - (prevByName.get(r.name) ?? 0) : null,
  }));
}

export default async function SdpDocumentPage({
  searchParams,
}: {
  searchParams: { asOf?: string; periodStart?: string };
}) {
  const asOf = searchParams.asOf || todayIso();
  const periodStart = searchParams.periodStart || undefined;

  const [allEvents, allOutputs] = await Promise.all([listOpjakEvents(), listOutputItems()]);

  const events = filterByAsOfDate(allEvents, asOf);
  const outputs = filterByAsOfDate(allOutputs, asOf);
  const report = buildSdpReport(events, outputs);
  const itemRows = buildSdpItemRows(events, outputs);

  const previousReport = periodStart
    ? buildSdpReport(filterBeforeDate(allEvents, periodStart), filterBeforeDate(allOutputs, periodStart))
    : null;

  const topics = withDelta(report.topics, previousReport?.topics ?? null);
  const kinds = withDelta(report.kinds, previousReport?.kinds ?? null);
  const ageGroups = withPercentDelta(report.ageGroups, previousReport?.ageGroups ?? null);
  const channels = withReachDelta(report.channels, previousReport?.channels ?? null);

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
            Kumulativní stav ke dni <strong>{formatCzechDate(asOf)}</strong>
            {periodStart ? (
              <>
                {" "}
                (sledované období od <strong>{formatCzechDate(periodStart)}</strong> do{" "}
                <strong>{formatCzechDate(asOf)}</strong>, přírůstek oproti stavu před jeho
                začátkem)
              </>
            ) : null}
          </p>
          <p className="text-xs text-muted">Dokument vygenerován {formatCzechDate(todayIso())}.</p>
        </div>

        <p className="rounded-lg bg-surface p-3 text-xs text-muted">
          Specifické datové položky se dle Pravidel pro žadatele a příjemce vykazují kumulativně za
          celou dobu realizace projektu – čísla níže tedy odpovídají součtu všech akcí a výstupů
          zrealizovaných/publikovaných do uvedeného data včetně, ne jen za poslední sledované
          období. Zařazení jednotlivých akcí a výstupů do témat (RgŠ27) a typů (RgŠ28) je odvozeno
          automaticky podle typu akce/výstupu (viz podkladová tabulka na konci dokumentu a metodika
          v src/lib/sdp.ts), cílová věková skupina (RgŠ29) a dosah (RgŠ30) jsou zadávány ručně u
          jednotlivých akcí/výstupů.
        </p>

        <RowSection title="OPJAK_RgŠ27 – Téma akcí občanského vzdělávání" rows={topics} />
        <RowSection title="OPJAK_RgŠ28 – Typ osvětové akce občanského vzdělávání" rows={kinds} />

        <section>
          <h2 className="mb-2 text-base font-bold text-dark">
            OPJAK_RgŠ29 – Zaměření dle věku cílové skupiny
          </h2>
          <table>
            <thead>
              <tr>
                <th>Číselník</th>
                <th>Číslo (%) k zápisu</th>
                {periodStart ? <th>Přírůstek (p. b.)</th> : null}
                <th>Počet akcí/výstupů</th>
              </tr>
            </thead>
            <tbody>
              {ageGroups.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td>
                    <strong>{formatIskpNumber(row.percent)}</strong>
                  </td>
                  {periodStart ? (
                    <td>{row.delta !== null ? formatSignedIskpNumber(row.delta) : "-"}</td>
                  ) : null}
                  <td>{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="mb-2 text-base font-bold text-dark">
            OPJAK_RgŠ30 – Způsob komunikace s cílovou skupinou
          </h2>
          <table>
            <thead>
              <tr>
                <th>Číselník</th>
                <th>Číslo (interakce) k zápisu</th>
                {periodStart ? <th>Přírůstek</th> : null}
                <th>Počet akcí/výstupů</th>
              </tr>
            </thead>
            <tbody>
              {channels.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td>
                    <strong>{formatIskpNumber(row.reach)}</strong>
                  </td>
                  {periodStart ? (
                    <td>{row.delta !== null ? formatSignedIskpNumber(row.delta) : "-"}</td>
                  ) : null}
                  <td>{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <ItemRowsSection rows={itemRows} />

        <p className="text-xs text-muted">
          Zdroje dat: u prezenčních (živých) akcí – workshopů, hackathonů, kurzů, živého nahrávání
          podcastu apod. – prezenční listina; u webinářů registrace v systému. U výstupů (podcast,
          video, grafický explainer) Google Analytics (web), YouTube, Spotify for Creators a Apple
          Podcasts Connect dle ručně zadaných hodnot u jednotlivého výstupu (viz sloupec „Zdroj
          dat" výše) – tato data se do systému zatím zadávají ručně, nejsou stahována automaticky.
        </p>
      </div>
    </>
  );
}

function formatSignedIskpNumber(n: number): string {
  return `${n > 0 ? "+" : ""}${formatIskpNumber(n)}`;
}

function RowSection({
  title,
  rows,
}: {
  title: string;
  rows: (SdpRow & { delta: number | null })[];
}) {
  const showDelta = rows.some((r) => r.delta !== null);
  return (
    <section>
      <h2 className="mb-2 text-base font-bold text-dark">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-xs text-muted">Zatím žádná data.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Číselník</th>
              <th>Číslo k zápisu</th>
              {showDelta ? <th>Přírůstek</th> : null}
              <th>Text</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td>
                  <strong>{formatIskpNumber(row.count)}</strong>
                </td>
                {showDelta ? (
                  <td>{row.delta !== null ? formatSignedIskpNumber(row.delta) : "-"}</td>
                ) : null}
                <td>{row.text ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function ItemRowsSection({ rows }: { rows: SdpItemRow[] }) {
  return (
    <section>
      <h2 className="mb-2 text-base font-bold text-dark">
        Podklad – jednotlivé akce a výstupy (doložitelnost součtů výše)
      </h2>
      <table>
        <thead>
          <tr>
            <th>Datum</th>
            <th>Název</th>
            <th>RgŠ27</th>
            <th>RgŠ28</th>
            <th>RgŠ29</th>
            <th>RgŠ30</th>
            <th>Interakce</th>
            <th>Zdroj dat</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{formatCzechDate(r.date)}</td>
              <td>{r.name}</td>
              <td>{r.topic}</td>
              <td>{r.eventKind}</td>
              <td>{r.ageGroup}</td>
              <td>{r.channel}</td>
              <td>{r.interactions}</td>
              <td>{r.source}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
