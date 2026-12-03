import Link from "next/link";
import { loadReportingData, parsePeriod, todayIso } from "@/lib/reportingData";
import { buildChecks, type DuplicateRecord, type Issue } from "@/lib/checks";
import { mergePersonEmailAction } from "../actions";
import PeriodForm, { formatCzechDate } from "@/components/admin/PeriodForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Kontrola před ZoR – Administrace" };

export default async function KontrolaPage({
  searchParams,
}: {
  searchParams: { od?: string; do?: string };
}) {
  const { from, to, justEnded } = parsePeriod(searchParams);
  const issues = buildChecks(await loadReportingData(), from, to, todayIso());
  const errors = issues.filter((i) => i.severity === "chyba");
  const warnings = issues.filter((i) => i.severity === "varovani");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-dark">Kontrola před ZoR</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Před odevzdáním zprávy o realizaci: najde v akcích a dílech za zvolené období nesoulady
          s parametry ZPP a chybějící údaje (délka akce, počet podpisů, věková skupina, dosah…).
          Až bude vše v pořádku, stáhněte povinné přílohy ZoR níže.
        </p>
      </div>

      <PeriodForm from={from} to={to} action="/admin/kontrola" justEnded={justEnded} />

      <Attachments
        to={to}
        errors={errors.filter((i) => i.area === "Akce" || i.area === "Výstup").length}
      />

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

// Povinné přílohy ZoR vyplněné do oficiálních vzorů (kumulativně k datu „do").
function Attachments({ to, errors }: { to: string; errors: number }) {
  const q = `do=${to}`;
  return (
    <section className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-dark">Povinné přílohy ZoR k {formatCzechDate(to)}</h2>
      <p className="mt-1 text-xs text-muted">
        Vyplněné oficiální vzory výzvy (xlsx), kumulativně od začátku projektu do data „do“, s
        pořadovým číslem ZoR u každého řádku. Před odesláním je zkontrolujte a doplňte, co AMOS
        neeviduje.
        {errors > 0 ? (
          <strong className="text-red-700">
            {" "}
            Nejdřív opravte chyby u akcí a výstupů níže, jinak se propíšou do příloh.
          </strong>
        ) : null}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={`/admin/zor/soupiska-510172?${q}`}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
        >
          Soupiska k plnění indikátoru 510 172
        </a>
        <a
          href={`/admin/zor/prehled-525105?${q}`}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
        >
          Přehled účastníků OV (525 105)
        </a>
      </div>
    </section>
  );
}

// Rychlá oprava duplicitní osoby: přehled záznamů s odkazem do akce a
// sjednocení e-mailu u všech registrací na akce.
function DuplicateFix({ records }: { records: DuplicateRecord[] }) {
  const emails = Array.from(new Set(records.map((r) => r.email).filter(Boolean)));
  const regIds = records.filter((r) => r.kind === "registrace").map((r) => r.id);
  return (
    <div className="mt-3 space-y-2 rounded-lg bg-surface p-3 text-xs">
      <ul className="space-y-1">
        {records.map((r) => (
          <li key={`${r.kind}-${r.id}`} className="flex flex-wrap items-center gap-x-2">
            <span className="text-muted">{formatCzechDate(r.date)}</span>
            <span className="text-ink">{r.label}</span>
            <span>
              {r.firstName} {r.lastName} · {r.email || <em className="text-muted">bez e-mailu</em>}
            </span>
            {r.eventId ? (
              <Link href={`/admin/akce/${r.eventId}`} className="text-accent hover:underline">
                upravit v akci
              </Link>
            ) : (
              <Link href="/admin/plneni/komunita/csv" className="text-accent hover:underline">
                seznam členů
              </Link>
            )}
          </li>
        ))}
      </ul>
      {/* Sjednocení má smysl jen při různých e-mailech nebo chybějícím e-mailu. */}
      {emails.length > 0 && regIds.length > 0 && (emails.length > 1 || records.some((r) => !r.email)) ? (
        <form action={mergePersonEmailAction} className="flex flex-wrap items-center gap-2">
          {regIds.map((id) => (
            <input key={id} type="hidden" name="regId" value={id} />
          ))}
          <span className="text-ink">Jde o jednu osobu – sjednotit e-mail u registrací na akce na:</span>
          <select name="email" defaultValue={emails[0]} className="rounded border border-black/15 px-2 py-1">
            {emails.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-accent px-3 py-1 font-bold text-white hover:bg-accent/90"
          >
            Sjednotit
          </button>
        </form>
      ) : null}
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
            {i.duplicates ? <DuplicateFix records={i.duplicates} /> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
