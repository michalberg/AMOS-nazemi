// Výběr sledovaného období (od–do) – obyčejný GET formulář, parametry ?od=&do=.
// Prázdné „od" = od začátku projektu.

export default function PeriodForm({
  from,
  to,
  action,
  hint,
}: {
  from: string | null;
  to: string;
  action: string;
  hint?: string;
}) {
  return (
    <form
      action={action}
      method="get"
      className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm"
    >
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Období od</span>
        <input
          type="date"
          name="od"
          defaultValue={from ?? ""}
          className="rounded-lg border border-black/15 px-3 py-2 text-sm text-ink"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">do</span>
        <input
          type="date"
          name="do"
          defaultValue={to}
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
