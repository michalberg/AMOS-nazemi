import Link from "next/link";
import { loadReportingData, parsePeriod, todayIso } from "@/lib/reportingData";
import { buildChecks, type Issue } from "@/lib/checks";
import PeriodForm, { formatCzechDate } from "@/components/admin/PeriodForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Kontrola před ZoR – Administrace" };

export default async function KontrolaPage({
  searchParams,
}: {
  searchParams: { od?: string; do?: string };
}) {
  const { from, to } = parsePeriod(searchParams);
  const issues = buildChecks(await loadReportingData(), from, to, todayIso());
  const errors = issues.filter((i) => i.severity === "chyba");
  const warnings = issues.filter((i) => i.severity === "varovani");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-dark">Kontrola před ZoR</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Nesoulady, které ŘO vytýkal v 1. Zprávě o realizaci: délka a forma akce vs. ZPP, počet
          podpisů na prezenční listině vs. účastníci v AMOS, chybějící kontakty a docházka, rozsah
          dílů podcastu, neuzavřené série a možné duplicitní osoby. Projděte před každou ZoR.
        </p>
      </div>

      <PeriodForm from={from} to={to} action="/admin/kontrola" />

      {issues.length === 0 ? (
        <p className="rounded-xl bg-green-50 p-5 text-sm text-green-800">
          V období {from ? `${formatCzechDate(from)} – ` : "do "}
          {formatCzechDate(to)} nebyl nalezen žádný nesoulad.
        </p>
      ) : (
        <>
          <IssueList title={`Chyby (${errors.length})`} issues={errors} tone="red" />
          <IssueList title={`Upozornění (${warnings.length})`} issues={warnings} tone="amber" />
        </>
      )}
    </div>
  );
}

function IssueList({ title, issues, tone }: { title: string; issues: Issue[]; tone: "red" | "amber" }) {
  if (issues.length === 0) return null;
  const border = tone === "red" ? "border-red-400" : "border-amber-400";
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">{title}</h2>
      <ul className="space-y-2">
        {issues.map((i, idx) => (
          <li key={idx} className={`rounded-xl border-l-4 ${border} bg-white p-4 shadow-sm`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-dark">{i.title}</p>
              <span className="text-xs text-muted">
                {i.area}
                {i.date ? ` · ${formatCzechDate(i.date)}` : ""}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-ink">
              {i.href ? (
                <Link href={i.href} className="text-accent hover:underline">
                  {i.subject}
                </Link>
              ) : (
                i.subject
              )}
            </p>
            <p className="mt-1 text-xs text-muted">{i.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
