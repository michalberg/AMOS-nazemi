// Výběr sledovaného období (od–do) – obyčejný GET formulář, parametry ?od=&do=.
// Prázdné „od" = od začátku projektu. Vlevo rozbalovací výběr předvoleb období
// ZoR podle harmonogramu v config/projekt.ts, vedle vlastní data od–do.
import { zorPeriods } from "@/lib/zpp";
import PeriodPresetSelect from "./PeriodPresetSelect";

export default function PeriodForm({
  from,
  to,
  action,
  hint,
  justEnded,
}: {
  from: string | null;
  to: string;
  action: string;
  hint?: string;
  // NaZemi: období zvolené automaticky, protože právě skončilo (viz parsePeriod).
  justEnded?: { number: number; to: string } | null;
}) {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
  // Předvolby: období ZoR, která už začala (probíhající do dneška), a celý projekt.
  const options = [
    ...zorPeriods()
      .filter((p) => p.from <= today)
      .map((p) => {
        const periodTo = p.to < today ? p.to : today;
        return {
          from: p.from as string | null,
          to: periodTo,
          label: `${p.number}. ZoR (${formatCzechDate(p.from)} – ${formatCzechDate(p.to)})${p.to >= today ? " – probíhá" : ""}`,
          href: `${action}?${periodQuery(p.from, periodTo)}`,
        };
      })
      .reverse(),
    {
      from: null as string | null,
      to: today,
      label: "Od začátku projektu do dneška",
      href: `${action}?${periodQuery(null, today)}`,
    },
  ];
  const active = options.find((o) => o.from === from && o.to === to);
  return (
    <form
      // Nový klíč při změně období → políčka od–do převezmou nové hodnoty.
      key={`${from ?? ""}_${to}`}
      action={action}
      method="get"
      className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm"
    >
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Sledované období</span>
        <PeriodPresetSelect options={options} value={active?.href ?? ""} />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Období od</span>
        <input
          type="date"
          name="od"
          defaultValue={from ?? ""}
          max={today}
          className="rounded-lg border border-black/15 px-3 py-2 text-sm text-ink"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">do</span>
        <input
          type="date"
          name="do"
          defaultValue={to}
          max={today}
          required
          className="rounded-lg border border-black/15 px-3 py-2 text-sm text-ink"
        />
      </label>
      <button
        type="submit"
        className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
      >
        Zobrazit
      </button>
      {justEnded ? (
        <p className="basis-full rounded-lg bg-panel px-3 py-2 text-sm text-ink">
          Zobrazuje se {justEnded.number}. období ZoR, které skončilo{" "}
          {formatCzechDate(justEnded.to)}. Probíhající období vyberete v nabídce Sledované období.
        </p>
      ) : null}
      <p className="basis-full text-xs text-muted">
        {hint ??
          "Sledované období ZoR. Bez data „od“ se zobrazí stav od začátku projektu. Přírůstek = za období, kumulativně = od začátku projektu do data „do“."}
      </p>
    </form>
  );
}

export function formatCzechDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${Number(d)}. ${Number(m)}. ${y}`;
}

export function periodQuery(from: string | null, to: string): string {
  const sp = new URLSearchParams();
  if (from) sp.set("od", from);
  sp.set("do", to);
  return sp.toString();
}
