"use client";

import { useRouter } from "next/navigation";

// Rozbalovací výběr sledovaného období ZoR – po výběru rovnou přepne stránku.
export default function PeriodPresetSelect({
  options,
  value,
}: {
  options: { label: string; href: string }[];
  value: string; // href aktuálně zvolené předvolby, "" = vlastní období
}) {
  const router = useRouter();
  return (
    <select
      value={value}
      onChange={(e) => {
        if (e.target.value) router.push(e.target.value);
      }}
      className="rounded-lg border border-black/15 px-3 py-2 text-sm text-ink"
    >
      {value === "" ? <option value="">Vlastní období</option> : null}
      {options.map((o) => (
        <option key={o.href} value={o.href}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
