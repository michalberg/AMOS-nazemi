"use client";

import { useFormState, useFormStatus } from "react-dom";
import { clearDemoDataAction, seedDemoDataAction, type DemoDataState } from "./actions";

// Panel pro vyzkoušení systému s testovacími daty (src/lib/demoData.ts).
// Zobrazuje se jen proti emulátoru nebo s DEMO_DATA_ENABLED=true.
const initial: DemoDataState = { ok: false };

export default function DemoDataPanel({ count }: { count: number }) {
  const [seedState, seedAction] = useFormState(seedDemoDataAction, initial);
  const [clearState, clearAction] = useFormState(clearDemoDataAction, initial);
  const state = clearState.message || clearState.error ? clearState : seedState;

  return (
    <section className="mt-10 rounded-xl border border-dashed border-dark/40 bg-white p-6">
      <h2 className="font-bold text-dark">Testovací data</h2>
      <p className="mt-1 text-sm text-muted">
        Pro vyzkoušení systému: vytvoří ukázkové akce ke všem výstupům projektu s vymyšlenými
        účastníky, díly obsahových výstupů a několik typických chyb, které ukáže stránka
        Kontrola ZoR. Testovací data se propíšou do Plnění, Indikátorů, SDP i příloh ZoR,
        proto je po vyzkoušení smažte. Mazání odstraní jen testovací záznamy, ručně zadané
        akce a díly zůstanou.
      </p>
      <p className="mt-2 text-sm text-ink">
        {count > 0 ? `V systému je ${count} testovacích akcí a dílů.` : "Testovací data v systému nejsou."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <form action={seedAction}>
          <Submit label="Naplnit testovacími daty" pendingLabel="Vytvářím…" primary disabled={count > 0} />
        </form>
        <form
          action={clearAction}
          onSubmit={(e) => {
            if (!confirm("Smazat všechna testovací data?")) e.preventDefault();
          }}
        >
          <Submit label="Smazat testovací data" pendingLabel="Mažu…" disabled={count === 0} />
        </form>
      </div>
      {state.message ? <p className="mt-3 text-sm text-green-800">{state.message}</p> : null}
      {state.error ? <p className="mt-3 text-sm text-red-700">{state.error}</p> : null}
    </section>
  );
}

function Submit({
  label,
  pendingLabel,
  primary,
  disabled,
}: {
  label: string;
  pendingLabel: string;
  primary?: boolean;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={
        primary
          ? "rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90 disabled:opacity-40"
          : "rounded-lg border border-accent px-4 py-2 text-sm font-bold text-accent hover:bg-accent/5 disabled:opacity-40"
      }
    >
      {pending ? pendingLabel : label}
    </button>
  );
}
