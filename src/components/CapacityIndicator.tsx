export default function CapacityIndicator({
  capacity,
  taken,
}: {
  capacity: number;
  taken: number;
}) {
  const remaining = Math.max(0, capacity - taken);
  const pct = capacity > 0 ? Math.min(100, Math.round((taken / capacity) * 100)) : 0;
  // Urgence: zbývá ≤ 20 % nebo ≤ 5 míst
  const low = remaining <= Math.max(5, Math.ceil(capacity * 0.2));

  const word =
    remaining === 1
      ? "volné místo"
      : remaining >= 2 && remaining <= 4
        ? "volná místa"
        : "volných míst";

  return (
    <div
      className={`mt-6 rounded-xl border p-4 ${low ? "border-amber-300 bg-amber-50" : "border-accent/20 bg-accent/5"}`}
    >
      {low ? (
        <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
          Poslední volná místa
        </p>
      ) : null}
      <div className="flex items-baseline justify-between gap-3">
        <span className={`text-lg font-bold ${low ? "text-amber-700" : "text-accent"}`}>
          Zbývá {remaining} {word}
        </span>
        <span className="shrink-0 text-xs text-muted">
          {taken} z {capacity} obsazeno
        </span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/10">
        <div
          className={`h-full rounded-full ${low ? "bg-amber-500" : "bg-accent"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
