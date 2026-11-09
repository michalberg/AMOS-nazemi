import Link from "next/link";
import { notFound } from "next/navigation";
import { PROJECT_REPORTING } from "@/config/projekt";
import { listFeedbackByEvent, summarizeFeedback } from "@/lib/feedback";
import { loadReportingData, todayIso } from "@/lib/reportingData";
import { participantsByEvent, outputReachTotal } from "@/lib/reporting";
import {
  AGE_TARGET_GROUP_LABELS,
  GOOD_PRACTICE_STATUSES,
  GOOD_PRACTICE_STATUS_LABELS,
} from "@/lib/types";
import { eventCountDate, getOutput, zorPeriods } from "@/lib/zpp";
import { formatCzechDate } from "@/components/admin/PeriodForm";
import { saveGoodPracticeAction } from "../../../actions";

export const dynamic = "force-dynamic";

export const metadata = { title: "Příklad dobré praxe – Administrace" };

const FORM_LABELS = { online: "online", prezencni: "prezenční", hybridni: "hybridní" } as const;

export default async function GoodPracticePage({ params }: { params: { outputId: string } }) {
  const output = getOutput(params.outputId);
  if (!output) notFound();

  const today = todayIso();
  const data = await loadReportingData();
  const gp = data.goodPractices?.find((g) => g.outputId === output.id);
  const owners = Array.from(
    new Set((data.goodPractices ?? []).map((g) => g.owner).filter((x): x is string => !!x))
  ).sort((a, b) => a.localeCompare(b, "cs"));

  // Podklady pro „Informace o realizaci výstupu" ze skutečně proběhlých akcí/dílů.
  const byEvent = participantsByEvent(data);
  const events = data.events
    // Jen proběhlé akce (vícedenní až po skončení), stejně jako v indikátoru 510 172.
    .filter((e) => {
      if (e.eventType !== output.id) return false;
      const d = eventCountDate(e);
      return d !== null && d <= today;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const items = data.outputItems
    .filter((i) => i.seriesType === output.id && i.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const feedback = await Promise.all(events.map((e) => listFeedbackByEvent(e.id)));

  const realizationLines = [
    ...events.map((e, i) => {
      const fb = feedback[i];
      const q1 = summarizeFeedback(fb)[0];
      const date = e.endDate && e.endDate !== e.date
        ? `${formatCzechDate(e.date)} – ${formatCzechDate(e.endDate)}`
        : formatCzechDate(e.date);
      const parts = [
        `${date}: ${e.name}`,
        e.isOnline ? "online" : e.location,
        `${(byEvent.get(e.id) ?? []).length} účastníků`,
      ];
      if (fb.length) parts.push(`zpětná vazba ${fb.length}×, přínos ${q1.average.toFixed(1).replace(".", ",")}/5`);
      return parts.join(", ");
    }),
    ...items.map((i) => {
      const reach = outputReachTotal(i);
      return `${formatCzechDate(i.date)}: ${i.title}${reach ? `, dosah ${reach}` : ""}${i.url ? ` (${i.url})` : ""}`;
    }),
  ];
  const participantsTotal = events.reduce((s, e) => s + (byEvent.get(e.id) ?? []).length, 0);
  const ageGroups = Array.from(
    new Set(
      [...events.map((e) => e.ageTargetGroup), ...items.map((i) => i.ageTargetGroup)].filter(
        (g): g is NonNullable<typeof g> => !!g
      )
    )
  ).map((g) => AGE_TARGET_GROUP_LABELS[g]);

  const zakladniUdaje = [
    `Číslo výstupu dle ZPP: ${output.code}`,
    `Téma: ${output.themes.map((t) => (PROJECT_REPORTING.themeLabels[t] ?? t).trim()).join("; ")}`,
    `Cílová skupina: ${ageGroups.length ? ageGroups.join(", ") : AGE_TARGET_GROUP_LABELS[output.defaultAgeTargetGroup]}`,
    output.participantsTarget ? `Předpokládaný počet účastníků: ${output.participantsTarget}` : null,
    `Délka / rozsah: ${output.scope}`,
    `Forma: ${FORM_LABELS[output.form]}`,
    `Vzdělávací metody: ${output.methods}`,
  ]
    .filter(Boolean)
    .join("\n");

  const realizace = [
    `Počet realizací v projektu: ${events.length + items.length} (plán dle ZPP: ${output.runs * output.unitsPerRun})`,
    events.length ? `Účastníků celkem: ${participantsTotal}` : null,
    "",
    ...realizationLines,
  ]
    .filter((x) => x !== null)
    .join("\n");

  const periods = zorPeriods();

  return (
    <div className="space-y-6">
      <Link href={`/admin/plneni#vystup-${output.id}`} className="text-sm text-accent hover:underline">
        ← Zpět na plnění výstupů
      </Link>
      <div>
        <h1 className="text-2xl font-bold text-dark">Příklad dobré praxe</h1>
        <p className="mt-1 text-sm text-muted">
          {output.code} {output.label}. Jeden příklad na jeden výstup ZPP, bez ohledu na počet
          realizací. Text příkladu se píše v pracovním dokumentu, AMOS eviduje stav a podklady.
        </p>
      </div>

      <form action={saveGoodPracticeAction} className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
        <input type="hidden" name="outputId" value={output.id} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Stav">
            <select name="status" defaultValue={gp?.status ?? "nezahajeno"} className={inputClass}>
              {GOOD_PRACTICE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {GOOD_PRACTICE_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Vlastník výstupu (jméno v týmu)">
            <input name="owner" defaultValue={gp?.owner ?? ""} list="pdp-owners" className={inputClass} />
            <datalist id="pdp-owners">
              {owners.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </Field>
          <Field label="Tvůrci výstupu">
            <input name="authors" defaultValue={gp?.authors ?? ""} className={inputClass} />
          </Field>
          <Field label="Odborný garant výstupu">
            <input name="guarantor" defaultValue={gp?.guarantor ?? ""} className={inputClass} />
          </Field>
          <Field label="Pracovní dokument (odkaz)">
            <input name="workDocUrl" type="url" defaultValue={gp?.workDocUrl ?? ""} placeholder="https://…" className={inputClass} />
          </Field>
          <Field label="Kde je příklad zveřejněn (odkaz)">
            <input name="publishedUrl" type="url" defaultValue={gp?.publishedUrl ?? ""} placeholder="https://…" className={inputClass} />
          </Field>
          <Field label="Odevzdat v ZoR (plán)">
            <ZorSelect name="plannedZor" value={gp?.plannedZor} periods={periods} />
          </Field>
          <Field label="Odevzdáno v ZoR">
            <ZorSelect name="submittedZor" value={gp?.submittedZor} periods={periods} />
          </Field>
          <Field label="Datum vzniku finální verze">
            <input name="finalDate" type="date" defaultValue={gp?.finalDate ?? ""} className={inputClass} />
          </Field>
        </div>
        <Field label="Připomínky ŘO a jejich vypořádání (text nebo odkaz)">
          <textarea name="roComments" rows={3} defaultValue={gp?.roComments ?? ""} className={inputClass} />
        </Field>
        <Field label="Poznámka">
          <textarea name="note" rows={2} defaultValue={gp?.note ?? ""} className={inputClass} />
        </Field>
        <button type="submit" className="rounded-lg bg-accent px-6 py-3 font-bold text-white hover:bg-accent/90">
          Uložit
        </button>
      </form>

      <section className="space-y-3 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-accent">Podklady z AMOS</h2>
        <p className="text-xs text-muted">
          Ke zkopírování do příkladu. Údaje jsou z konfigurace výstupu a z evidence akcí a dílů k
          dnešnímu dni. Anotaci, cíle, kompetence a interakce doplňte v dokumentu.
        </p>
        <Field label="1. Základní údaje (část)">
          <textarea readOnly rows={8} value={zakladniUdaje} className={`${inputClass} font-mono text-xs`} />
        </Field>
        <Field label="3. Informace o realizaci výstupu (podklad)">
          <textarea
            readOnly
            rows={Math.min(20, realizationLines.length + 4)}
            value={realizace}
            className={`${inputClass} font-mono text-xs`}
          />
        </Field>
      </section>
    </div>
  );
}

function ZorSelect({
  name,
  value,
  periods,
}: {
  name: string;
  value?: number;
  periods: { number: number; from: string; to: string }[];
}) {
  return (
    <select name={name} defaultValue={value ?? ""} className={inputClass}>
      <option value="">—</option>
      {periods.map((p) => (
        <option key={p.number} value={p.number}>
          {p.number}. ZoR ({formatCzechDate(p.from)} – {formatCzechDate(p.to)})
        </option>
      ))}
    </select>
  );
}

const inputClass =
  "w-full rounded-lg border border-black/15 px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {children}
    </label>
  );
}
