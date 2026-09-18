"use client";

import { useState } from "react";

const inputClass =
  "rounded-lg border border-black/15 px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";

export default function DocumentForm() {
  const [withDelta, setWithDelta] = useState(false);

  return (
    <form action="/admin/sdp/dokument" method="get" className="rounded-xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink" htmlFor="asOf">
            Sledované období do (konec, za které podáváte ZoR) *
          </label>
          <input id="asOf" name="asOf" type="date" required className={inputClass} />
          <span className="mt-1 block text-xs text-muted">dd.mm.rrrr</span>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
        >
          Vygenerovat dokument k ZoR
        </button>
      </div>

      <label className="mt-4 flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={withDelta}
          onChange={(e) => setWithDelta(e.target.checked)}
          className="h-4 w-4"
        />
        Chci doplnit i přírůstky (kolik akcí/výstupů/interakcí přibylo jen za toto období)
      </label>

      {withDelta ? (
        <div className="mt-3">
          <label className="mb-1 block text-sm font-medium text-ink" htmlFor="periodStart">
            Přírůstky počítat od
          </label>
          <input id="periodStart" name="periodStart" type="date" className={inputClass} />
          <span className="mt-1 block text-xs text-muted">
            dd.mm.rrrr – zpravidla první den aktuálního sledovaného období ZoR.
          </span>
        </div>
      ) : null}
    </form>
  );
}
