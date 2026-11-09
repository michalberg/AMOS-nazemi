"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { EVENT_TYPE_LABELS } from "@/lib/types";
import type { EventDoc } from "@/lib/types";

export default function IndicatorsFilter({
  events,
  activeTypes,
  activeEventIds,
  duplicatesOnly,
}: {
  events: EventDoc[];
  activeTypes: string[];
  activeEventIds: string[];
  duplicatesOnly: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function buildUrl(patch: {
    types?: string[];
    events?: string[];
    duplicates?: boolean;
  }) {
    const types = patch.types ?? activeTypes;
    const eventIds = patch.events ?? activeEventIds;
    const dups = patch.duplicates !== undefined ? patch.duplicates : duplicatesOnly;
    // Zachovat ostatní parametry (období od–do).
    const sp = new URLSearchParams(searchParams.toString());
    sp.delete("types");
    sp.delete("events");
    sp.delete("duplicates");
    if (types.length) sp.set("types", types.join(","));
    if (eventIds.length) sp.set("events", eventIds.join(","));
    if (dups) sp.set("duplicates", "1");
    const q = sp.toString();
    return `${pathname}${q ? `?${q}` : ""}`;
  }

  function toggleType(type: string) {
    const next = activeTypes.includes(type)
      ? activeTypes.filter((t) => t !== type)
      : [...activeTypes, type];
    router.replace(buildUrl({ types: next }), { scroll: false });
  }

  function toggleEvent(id: string) {
    const next = activeEventIds.includes(id)
      ? activeEventIds.filter((e) => e !== id)
      : [...activeEventIds, id];
    router.replace(buildUrl({ events: next }), { scroll: false });
  }

  const hasFilters = activeTypes.length > 0 || activeEventIds.length > 0 || duplicatesOnly;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <details className="relative">
        <summary
          className={`cursor-pointer select-none list-none rounded-lg border px-3 py-2 text-sm font-medium ${
            activeTypes.length
              ? "border-accent bg-accent/5 text-accent"
              : "border-black/15 text-dark hover:bg-black/5"
          }`}
        >
          Typ akce{activeTypes.length ? ` (${activeTypes.length})` : " ▾"}
        </summary>
        <div className="absolute left-0 top-full z-10 mt-1 w-72 rounded-xl border border-black/10 bg-white p-3 shadow-lg">
          {(Object.entries(EVENT_TYPE_LABELS) as [string, string][]).map(([type, label]) => (
            <label
              key={type}
              className="flex cursor-pointer items-center gap-2 py-1 text-sm hover:text-accent"
            >
              <input
                type="checkbox"
                checked={activeTypes.includes(type)}
                onChange={() => toggleType(type)}
              />
              {label}
            </label>
          ))}
        </div>
      </details>

      <details className="relative">
        <summary
          className={`cursor-pointer select-none list-none rounded-lg border px-3 py-2 text-sm font-medium ${
            activeEventIds.length
              ? "border-accent bg-accent/5 text-accent"
              : "border-black/15 text-dark hover:bg-black/5"
          }`}
        >
          Konkrétní akce{activeEventIds.length ? ` (${activeEventIds.length})` : " ▾"}
        </summary>
        <div className="absolute left-0 top-full z-10 mt-1 max-h-72 w-96 overflow-y-auto rounded-xl border border-black/10 bg-white p-3 shadow-lg">
          {events.map((e) => (
            <label
              key={e.id}
              className="flex cursor-pointer items-start gap-2 py-1 text-sm hover:text-accent"
            >
              <input
                type="checkbox"
                className="mt-0.5 shrink-0"
                checked={activeEventIds.includes(e.id)}
                onChange={() => toggleEvent(e.id)}
              />
              <span>{e.name}</span>
            </label>
          ))}
        </div>
      </details>

      <label
        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${
          duplicatesOnly
            ? "border-accent bg-accent/5 text-accent"
            : "border-black/15 text-dark hover:bg-black/5"
        }`}
      >
        <input
          type="checkbox"
          checked={duplicatesOnly}
          onChange={(e) =>
            router.replace(buildUrl({ duplicates: e.target.checked }), { scroll: false })
          }
        />
        Jen opakovaní účastníci
      </label>

      {hasFilters ? (
        <a
          href={buildUrl({ types: [], events: [], duplicates: false })}
          className="rounded-lg border border-black/15 px-3 py-2 text-sm text-muted hover:text-dark"
        >
          Zrušit filtry
        </a>
      ) : null}
    </div>
  );
}
