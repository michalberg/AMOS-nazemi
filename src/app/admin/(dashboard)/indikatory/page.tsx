import Link from "next/link";
import { indicator, INDICATORS } from "@/config/projekt";
import { loadReportingData, parsePeriod } from "@/lib/reportingData";
import { buildPeriodIndicators } from "@/lib/reporting";
import { OUTPUTS, PROJECT_HAS_COMMUNITY, PROJECT_HAS_SERIES } from "@/lib/zpp";
import { progressColor } from "@/lib/utils";
import PeriodForm, { formatCzechDate, periodQuery } from "@/components/admin/PeriodForm";
import IndicatorsFilter from "./IndicatorsFilter";

export const dynamic = "force-dynamic";

export const metadata = { title: "Indikátory – Administrace" };

export default async function IndicatorsPage({
  searchParams,
}: {
  searchParams: { od?: string; do?: string; types?: string; events?: string; duplicates?: string };
}) {
  const { from, to, justEnded } = parsePeriod(searchParams);
  const activeTypes = searchParams.types?.split(",").filter(Boolean) ?? [];
  const activeEventIds = searchParams.events?.split(",").filter(Boolean) ?? [];
  const duplicatesOnly = searchParams.duplicates === "1";

  const data = await loadReportingData();
  const ind = buildPeriodIndicators(data, from, to);
  const eventById = new Map(data.events.map((e) => [e.id, e]));
  const newInPeriod = new Set(ind.personsInPeriod.map((p) => p.key));

  // Rozpad 525 105 dle odhadů z žádosti: unikátní osoby, které se zúčastnily
  // alespoň jedné akce daného výstupu (osoba může být u více výstupů).
  const personsByOutput = new Map<string, number>();
  for (const p of ind.personsCumulative) {
    for (const o of p.outputIds) personsByOutput.set(o, (personsByOutput.get(o) ?? 0) + 1);
  }

  // Tabulka účastníků s filtrem (typ akce, konkrétní akce, opakovaní)
  let people = ind.personsCumulative;
  if (activeTypes.length) {
    people = people.filter((p) =>
      p.outputIds.some((o) => activeTypes.includes(o))
    );
  }
  if (activeEventIds.length) {
    people = people.filter((p) => p.eventIds.some((id) => activeEventIds.includes(id)));
  }
  const duplicatesCount = people.filter((p) => p.eventNames.length > 1).length;
  if (duplicatesOnly) people = people.filter((p) => p.eventNames.length > 1);

  const community = ind.community[0];
  const gpCount = (status: string) =>
    (data.goodPractices ?? []).filter((g) => g.status === status).length;
  const q = periodQuery(from, to);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-dark">Indikátory</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted">
            Hodnoty indikátorů projektu za zvolené období: kolik osvětových akcí se započítalo
            a kolik různých lidí se akcí zúčastnilo. Pod nimi je seznam započítaných akcí
            a přehled účastníků.
          </p>
        </div>
        <a
          href={`/admin/indikatory/csv?${q}`}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
        >
          Stáhnout účastníky (CSV)
        </a>
      </div>

      <PeriodForm from={from} to={to} action="/admin/indikatory" justEnded={justEnded} />

      <section className="grid gap-3 md:grid-cols-2">
        <IndicatorCard
          code={indicator("akce").code}
          title={indicator("akce").name}
          unit={indicator("akce").unit}
          increment={ind.akceInPeriod.length}
          cumulative={ind.akceCumulative.length}
          target={indicator("akce").target}
          hasPeriod={!!from}
          note={
            PROJECT_HAS_SERIES
              ? "Samostatné akce k datu konání, série až po uzavření na stránce Plnění výstupů."
              : "Každá akce k datu konání (vícedenní k datu konce), každý díl online výstupu k datu zveřejnění."
          }
        />
        <IndicatorCard
          code={indicator("osoby").code}
          title={indicator("osoby").name}
          unit={indicator("osoby").unit}
          increment={ind.personsInPeriod.length}
          cumulative={ind.personsCumulative.length}
          target={indicator("osoby").target}
          hasPeriod={!!from}
          note={`Unikátní osoby z akcí v AMOS${PROJECT_HAS_COMMUNITY ? " a z registrací do komunity" : ""}; přírůstek = osoby, které se poprvé zúčastnily v období. Všech účastí celkem: ${ind.participationsCumulative}.`}
        />
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        {INDICATORS.filter((i) => i.role === "organizace" || i.role === "produkt").map((i) => (
          <div key={i.code} className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">{i.code}</p>
            <p className="text-sm font-semibold text-dark">{i.name}</p>
            <p className="mt-1 text-xs text-ink">
              Cílová hodnota: {i.target} ({i.unit})
            </p>
            <p className="mt-1 text-xs text-muted">{i.note}</p>
            {i.role === "produkt" ? (
              <p className="mt-2 text-xs text-ink">
                Příklady dobré praxe: schváleno{" "}
                <strong className="text-dark">{gpCount("schvaleno")}</strong> z {OUTPUTS.length},
                odevzdáno ŘO {gpCount("odevzdano") + gpCount("pripominky-ro")}, v přípravě{" "}
                {gpCount("rozpracovano") + gpCount("revize-garant") + gpCount("korektura")}.{" "}
                <Link href="/admin/plneni" className="text-accent hover:underline">
                  Plnění výstupů →
                </Link>
              </p>
            ) : null}
          </div>
        ))}
      </section>

      {community ? (
        <section className="rounded-xl bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-dark">
              {community.output.label} ({community.output.code})
            </h2>
            <Link href="/admin/plneni" className="text-xs text-accent hover:underline">
              Zadat aktuální počet členů →
            </Link>
          </div>
          <p className="mt-2 text-sm text-ink">
            Členů k {formatCzechDate(to)}:{" "}
            <strong className="text-dark">{community.atTo?.count ?? "nezadáno"}</strong> z plánovaných{" "}
            {community.output.memberTarget ?? "—"}
            {from && community.atTo ? (
              <>
                {" "}
                · přírůstek za období:{" "}
                <strong>{community.atTo.count - (community.beforeFrom?.count ?? 0)}</strong>
              </>
            ) : null}
            {community.atTo ? (
              <span className="text-muted"> (stav zadán k {formatCzechDate(community.atTo.date)})</span>
            ) : null}
          </p>
          <p className="mt-1 text-xs text-muted">
            {community.output.communitySignup?.countIn525105
              ? `Členové registrovaní formulářem (${personsByOutput.get(community.output.id) ?? 0}) se počítají do osob ${indicator("osoby").code} výše. Počet členů výše je ruční stav ze serveru.`
              : `Členové komunity nejsou v AMOS evidováni jménem, proto nejsou v počtu osob ${indicator("osoby").code} výše.`}{" "}
            Cíl {indicator("osoby").target} osob s nimi počítá ({community.output.participantsTarget} osob).
          </p>
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">
          Akce započítané do {indicator("akce").code} {from ? "v období" : "celkem"}
        </h2>
        {ind.akceInPeriod.length === 0 ? (
          <p className="rounded-lg bg-white p-4 text-sm text-muted">Žádné akce.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/10 text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Výstup</th>
                  <th className="px-4 py-3 font-medium">Akce</th>
                  <th className="px-4 py-3 font-medium">Započteno k</th>
                  <th className="px-4 py-3 font-medium">Dílčích akcí</th>
                  <th className="px-4 py-3 font-medium">Osob / dosah</th>
                </tr>
              </thead>
              <tbody>
                {ind.akceInPeriod.map((a) => (
                  <tr key={a.key} className="border-b border-black/5 last:border-0">
                    <td className="px-4 py-2 text-muted">{a.output.code}</td>
                    <td className="px-4 py-2">{a.title}</td>
                    <td className="px-4 py-2">{formatCzechDate(a.date)}</td>
                    <td className="px-4 py-2">{a.units}</td>
                    <td className="px-4 py-2">
                      {a.output.kind === "obsah" ? `${a.reach} (dosah)` : a.persons}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">
          Osoby podle výstupů
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {OUTPUTS.filter(
            (o) => o.participantsTarget && (o.kind === "akce" || o.communitySignup?.countIn525105)
          ).map((o) => {
            const count = personsByOutput.get(o.id) ?? 0;
            const target = o.participantsTarget ?? 0;
            const pct = target ? Math.min(100, Math.round((count / target) * 100)) : 0;
            return (
              <div key={o.id} className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-sm font-semibold text-dark">{o.label}</p>
                <p className="mt-0.5 text-xs text-muted">{o.code}</p>
                <p className="mt-2 text-xs">
                  Unikátních osob: <strong className="text-dark">{count}</strong> / {target}
                </p>
                <div className="mt-1.5 h-2 w-full rounded-full bg-black/10">
                  <div className={`h-2 rounded-full ${progressColor(pct)}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-accent">
          Přehled účastníků k {formatCzechDate(to)}
        </h2>
        <div className="mt-3">
          <IndicatorsFilter
            events={data.events.filter((e) => e.date <= to)}
            activeTypes={activeTypes}
            activeEventIds={activeEventIds}
            duplicatesOnly={duplicatesOnly}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-4">
          <Stat value={people.length} label="unikátních účastníků (filtr)" accent />
          <Stat value={duplicatesCount} label="účastníků na 2+ akcích" />
          {from ? <Stat value={ind.personsInPeriod.length} label="nových v období" /> : null}
        </div>

        {people.length === 0 ? (
          <p className="mt-4 rounded-lg bg-white p-6 text-muted">
            {duplicatesOnly ? "Žádní opakovaní účastníci." : "Zatím žádní účastníci."}
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/10 text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Příjmení a jméno</th>
                  <th className="px-4 py-3 font-medium">E-mail</th>
                  <th className="px-4 py-3 font-medium">První účast</th>
                  <th className="px-4 py-3 font-medium">Akce</th>
                </tr>
              </thead>
              <tbody>
                {people.map((p) => (
                  <tr
                    key={p.key}
                    className={`border-b border-black/5 align-top last:border-0 ${
                      p.eventNames.length > 1 ? "bg-accent/5" : ""
                    }`}
                  >
                    <td className="px-4 py-2">
                      {p.lastName} {p.firstName}
                      {from && newInPeriod.has(p.key) ? (
                        <span className="ml-1.5 rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-800">
                          nový v období
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-2">{p.email || "—"}</td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      {formatCzechDate(p.firstDate)}
                      <span className="block text-xs text-muted">výstup {p.firstOutputCode}</span>
                    </td>
                    <td className="px-4 py-2">
                      <ul className="list-disc pl-4">
                        {p.eventNames.map((e, i) => (
                          <li key={i}>{e}</li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function IndicatorCard({
  code,
  title,
  unit,
  increment,
  cumulative,
  target,
  hasPeriod,
  note,
}: {
  code: string;
  title: string;
  unit: string;
  increment: number;
  cumulative: number;
  target: number;
  hasPeriod: boolean;
  note: string;
}) {
  const pct = target > 0 ? Math.min(100, Math.round((cumulative / target) * 100)) : 0;
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-accent">{code}</p>
      <p className="text-sm font-semibold text-dark">{title}</p>
      <div className="mt-3 flex flex-wrap gap-6">
        {hasPeriod ? (
          <div>
            <div className="text-2xl font-bold text-dark">{increment}</div>
            <div className="text-xs text-muted">přírůstek za období</div>
          </div>
        ) : null}
        <div>
          <div className="text-2xl font-bold text-accent">{cumulative}</div>
          <div className="text-xs text-muted">
            kumulativně / cíl {target} {unit} ({pct} %)
          </div>
        </div>
      </div>
      <div className="mt-2 h-2 w-full rounded-full bg-black/10">
        <div className={`h-2 rounded-full ${progressColor(pct)}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">{note}</p>
    </div>
  );
}

function Stat({ value, label, accent }: { value: number; label: string; accent?: boolean }) {
  return (
    <div className="rounded-xl bg-white px-5 py-3 shadow-sm">
      <div className={`text-2xl font-bold ${accent ? "text-accent" : "text-dark"}`}>{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
