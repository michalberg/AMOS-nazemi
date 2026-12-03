import { loadReportingData, todayIso } from "@/lib/reportingData";
import { buildPlneni, type OutputPlneni, type RunStatus } from "@/lib/reporting";
import { needsManualCompletion, PROJECT_HAS_SERIES, totalRunsTarget } from "@/lib/zpp";
import { progressColor } from "@/lib/utils";
import { indicator } from "@/config/projekt";
import { formatCzechDate } from "@/components/admin/PeriodForm";
import Link from "next/link";
import { GOOD_PRACTICE_STATUS_LABELS, type GoodPracticeDoc } from "@/lib/types";
import {
  addCommunitySnapshotAction,
  completeSeriesRunAction,
  deleteCommunitySnapshotAction,
  reopenSeriesRunAction,
} from "../actions";

export const dynamic = "force-dynamic";

export const metadata = { title: "Plnění výstupů – Administrace" };

const FORM_LABELS = { online: "online", prezencni: "prezenční", hybridni: "hybridní" } as const;

export default async function PlneniPage() {
  const today = todayIso();
  const data = await loadReportingData();
  const { outputs, akce } = buildPlneni(data, today);
  const runsTarget = totalRunsTarget();
  const totalPct = Math.min(100, Math.round((akce.length / indicator("akce").target) * 100));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-dark">Plnění výstupů projektu</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Jak daleko je projekt s jednotlivými výstupy ze Základních parametrů projektu (ZPP):
          kolik akcí a dílů už proběhlo a kolik se jich započítalo do indikátoru{" "}
          {indicator("akce").code}. U každého výstupu je i stav jeho příkladu dobré praxe.
          {PROJECT_HAS_SERIES
            ? ` Série (výstup složený z více dílů nebo akcí) se do indikátoru ${indicator("akce").code} a do SDP RgŠ27–29 dostane až po uzavření tlačítkem níže.`
            : ""}
        </p>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-2 h-3 w-full rounded-full bg-black/10">
          <div
            className={`h-3 rounded-full ${progressColor(totalPct)}`}
            style={{ width: `${totalPct}%` }}
          />
        </div>
        <p className="text-sm text-ink">
          Započítaných osvětových akcí ({indicator("akce").code}) k dnešku:{" "}
          <strong className="text-dark">{akce.length}</strong> z {indicator("akce").target} ({totalPct} %)
          {runsTarget !== indicator("akce").target ? (
            <span className="ml-2 text-amber-700">
              Pozor: součet četností v konfiguraci ({runsTarget}) nesedí s cílovou hodnotou.
            </span>
          ) : null}
        </p>
      </div>

      <div className="space-y-4">
        {outputs.map((p) => (
          <OutputCard
            key={p.output.id}
            p={p}
            today={today}
            snapshots={data.snapshots}
            gp={data.goodPractices?.find((g) => g.outputId === p.output.id)}
            registered={(data.communityMembers ?? []).filter((m) => m.outputId === p.output.id).length}
          />
        ))}
      </div>
    </div>
  );
}

function OutputCard({
  p,
  today,
  snapshots,
  gp,
  registered,
}: {
  p: OutputPlneni;
  today: string;
  snapshots: { id: string; outputId: string; date: string; count: number; note?: string }[];
  gp?: GoodPracticeDoc;
  registered: number;
}) {
  const o = p.output;
  const manual = needsManualCompletion(o);
  const unitPct = p.unitsPlanned ? Math.min(100, Math.round((p.units / p.unitsPlanned) * 100)) : 0;

  return (
    <section id={`vystup-${o.id}`} className="scroll-mt-4 rounded-xl bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-dark">
          <span className="mr-2 text-muted">{o.code}</span>
          {o.label}
        </h2>
        <span className="text-sm text-ink">
          V indikátoru 510 172: <strong>{p.akce}</strong> / {o.runs}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">
        {FORM_LABELS[o.form]} · {o.scope}
        {o.runs > 1 && o.unitsPerRun > 1 ? ` · ${o.runs} běhy` : ""}
      </p>

      {o.kind !== "komunita" ? (
        <div className="mt-3">
          <div className="flex justify-between text-xs">
            <span>
              Realizováno ({o.unitLabel}): <strong className="text-dark">{p.units}</strong> /{" "}
              {p.unitsPlanned}
            </span>
            <span className="text-muted">{unitPct} %</span>
          </div>
          <div className="mt-1 h-2 w-full rounded-full bg-black/10">
            <div className={`h-2 rounded-full ${progressColor(unitPct)}`} style={{ width: `${unitPct}%` }} />
          </div>
        </div>
      ) : (
        <CommunityBlock
          p={p}
          today={today}
          snapshots={snapshots.filter((s) => s.outputId === o.id)}
          registered={registered}
        />
      )}

      {manual ? (
        <div className="mt-4 space-y-2">
          {p.runs.map((r) => (
            <RunRow key={r.run} p={p} r={r} today={today} />
          ))}
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted">
          {o.kind === "obsah"
            ? `Samostatné díly – každý se do 510 172 započítá automaticky k datu zveřejnění.`
            : o.multiDay
            ? "Vícedenní akce – každá se do 510 172 započítá automaticky k datu konce (po skončení)."
            : "Samostatné akce – každá se do 510 172 započítá automaticky k datu konání."}
        </p>
      )}

      <GoodPracticeRow outputId={o.id} gp={gp} />
    </section>
  );
}

// Stav příkladu dobré praxe k výstupu (indikátor 521 005).
function GoodPracticeRow({ outputId, gp }: { outputId: string; gp?: GoodPracticeDoc }) {
  const status = gp?.status ?? "nezahajeno";
  const tone =
    status === "schvaleno"
      ? "bg-green-100 text-green-800"
      : status === "pripominky-ro"
        ? "bg-red-100 text-red-800"
        : status === "nezahajeno"
          ? "bg-black/5 text-muted"
          : "bg-amber-100 text-amber-800";
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-3 text-sm">
      <span className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">Příklad dobré praxe</span>
        <span className={`rounded-full px-2 py-0.5 text-xs ${tone}`}>{GOOD_PRACTICE_STATUS_LABELS[status]}</span>
        {gp?.owner ? <span className="text-xs text-ink">{gp.owner}</span> : null}
        {gp?.submittedZor ? (
          <span className="text-xs text-muted">odevzdáno v {gp.submittedZor}. ZoR</span>
        ) : gp?.plannedZor ? (
          <span className="text-xs text-muted">plán: {gp.plannedZor}. ZoR</span>
        ) : null}
        {gp?.workDocUrl ? (
          <a href={gp.workDocUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline">
            dokument
          </a>
        ) : null}
      </span>
      <Link href={`/admin/plneni/pdp/${outputId}`} className="text-xs font-medium text-accent hover:underline">
        Upravit / podklady →
      </Link>
    </div>
  );
}

function RunRow({ p, r, today }: { p: OutputPlneni; r: RunStatus; today: string }) {
  const o = p.output;
  const label = o.kind === "komunita" ? "Komunita" : o.runs > 1 ? `${r.run}. běh` : "Série";
  // U dlouhodobého kurzu (1 akce = celý běh) nejde z počtu poznat, že skončil.
  const isFull = o.kind !== "komunita" && o.unitsPerRun > 1 && r.units >= o.unitsPerRun;

  if (r.completedDate) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm">
        <span>
          <strong>{label}</strong> {o.kind === "komunita" ? "započítána" : "uzavřena"} k{" "}
          {formatCzechDate(r.completedDate)}
          {o.kind !== "komunita" ? ` · ${r.units}/${o.unitsPerRun} (${o.unitLabel})` : ""}
          {r.note ? <span className="text-muted"> · {r.note}</span> : null}
          {o.kind !== "komunita" && r.units < o.unitsPerRun ? (
            <span className="ml-1 text-amber-700">– méně, než stanoví ZPP</span>
          ) : null}
        </span>
        <form action={reopenSeriesRunAction}>
          <input type="hidden" name="outputId" value={o.id} />
          <input type="hidden" name="run" value={r.run} />
          <button type="submit" className="text-xs text-muted hover:text-red-600 hover:underline">
            Zrušit uzavření
          </button>
        </form>
      </div>
    );
  }

  return (
    <form
      action={completeSeriesRunAction}
      className={`flex flex-wrap items-end gap-2 rounded-lg px-3 py-2 text-sm ${isFull ? "bg-amber-50" : "bg-surface"}`}
    >
      <input type="hidden" name="outputId" value={o.id} />
      <input type="hidden" name="run" value={r.run} />
      <span className="mr-2 self-center">
        <strong>{label}</strong>
        {o.kind !== "komunita" ? (
          <>
            {" "}
            · {r.units}/{o.unitsPerRun} ({o.unitLabel})
            {r.firstDate ? ` · ${formatCzechDate(r.firstDate)} – ${formatCzechDate(r.lastDate)}` : ""}
          </>
        ) : null}
        {isFull ? <span className="ml-1 text-amber-800">– hotovo, uzavřete sérii</span> : null}
      </span>
      <label className="text-xs text-muted">
        Datum dokončení
        <input
          type="date"
          name="completedDate"
          defaultValue={r.lastDate && r.lastDate <= today ? r.lastDate : today}
          max={today}
          required
          className="ml-1 rounded border border-black/15 px-2 py-1 text-sm text-ink"
        />
      </label>
      <input
        name="note"
        placeholder="Poznámka (volitelné)"
        className="rounded border border-black/15 px-2 py-1 text-sm"
      />
      <button
        type="submit"
        className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-white hover:bg-accent/90"
      >
        {o.kind === "komunita" ? "Započítat jako realizovanou" : "Uzavřít sérii"}
      </button>
    </form>
  );
}

function CommunityBlock({
  p,
  today,
  snapshots,
  registered,
}: {
  p: OutputPlneni;
  today: string;
  snapshots: { id: string; date: string; count: number; note?: string }[];
  registered: number;
}) {
  const target = p.output.memberTarget ?? 0;
  const count = p.community?.count ?? 0;
  const pct = target ? Math.min(100, Math.round((count / target) * 100)) : 0;
  return (
    <div className="mt-3 space-y-3">
      <div>
        <div className="flex justify-between text-xs">
          <span>
            Členů: <strong className="text-dark">{p.community ? count : "nezadáno"}</strong> / {target}
            {p.community ? ` (k ${formatCzechDate(p.community.date)})` : ""}
          </span>
          <span className="text-muted">{pct} %</span>
        </div>
        <div className="mt-1 h-2 w-full rounded-full bg-black/10">
          <div className={`h-2 rounded-full ${progressColor(pct)}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      {p.output.communitySignup ? (
        <p className="text-xs text-ink">
          Registrovaných přes formulář{" "}
          <a href="/klimadiscord" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
            /klimadiscord
          </a>
          : <strong className="text-dark">{registered}</strong>
          {p.output.communitySignup.inviteUrl ? null : (
            <span className="text-amber-700">
              {" "}
              · chybí pozvánka na Discord v konfiguraci – registrovaným ji pošlete ručně podle CSV
            </span>
          )}{" "}
          ·{" "}
          <a href="/admin/plneni/komunita/csv" className="text-accent hover:underline">
            stáhnout seznam (CSV)
          </a>
        </p>
      ) : null}

      <form action={addCommunitySnapshotAction} className="flex flex-wrap items-end gap-2 text-sm">
        <input type="hidden" name="outputId" value={p.output.id} />
        <label className="text-xs text-muted">
          K datu
          <input
            type="date"
            name="date"
            defaultValue={today}
            required
            className="ml-1 rounded border border-black/15 px-2 py-1 text-sm text-ink"
          />
        </label>
        <label className="text-xs text-muted">
          Počet členů celkem
          <input
            type="number"
            name="count"
            min={0}
            required
            className="ml-1 w-24 rounded border border-black/15 px-2 py-1 text-sm text-ink"
          />
        </label>
        <input
          name="note"
          placeholder="Zdroj / poznámka"
          className="rounded border border-black/15 px-2 py-1 text-sm"
        />
        <button
          type="submit"
          className="rounded-lg border border-accent px-3 py-1.5 text-xs font-bold text-accent hover:bg-accent/5"
        >
          Uložit stav
        </button>
      </form>

      {snapshots.length > 0 ? (
        <ul className="space-y-1 text-xs text-muted">
          {snapshots
            .slice()
            .reverse()
            .map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <span>
                  {formatCzechDate(s.date)}: <strong className="text-dark">{s.count}</strong>
                  {s.note ? ` · ${s.note}` : ""}
                </span>
                <form action={deleteCommunitySnapshotAction}>
                  <input type="hidden" name="id" value={s.id} />
                  <button type="submit" className="hover:text-red-600 hover:underline">
                    smazat
                  </button>
                </form>
              </li>
            ))}
        </ul>
      ) : null}
    </div>
  );
}
