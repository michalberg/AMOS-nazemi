"use client";

import { useFormState, useFormStatus } from "react-dom";
import { bulkAddAction, type BulkState } from "../../actions";

const initial: BulkState = { ok: false };

export default function BulkAddForm({ eventId }: { eventId: string }) {
  const action = bulkAddAction.bind(null, eventId);
  const [state, formAction] = useFormState(action, initial);

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <h2 className="font-bold text-dark">Hromadné přidání účastníků</h2>
      <p className="mt-1 text-sm text-muted">
        Jeden řádek = jeden účastník ve formátu:{" "}
        <code className="rounded bg-surface px-1">jméno, příjmení, email, věk</code>, kde
        věk je 1 (15–29), 2 (30–64) nebo 3 (65+). Status (účastník/náhradník) se přidělí
        automaticky podle kapacity. Email lze vynechat (např. u prezenční listiny z
        offline akce) – pak stačí <code className="rounded bg-surface px-1">jméno, příjmení, věk</code>.
      </p>

      {state.ok ? (
        <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Přidáno {state.added} záznamů.
        </p>
      ) : null}
      {state.error ? (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>
      ) : null}
      {state.errors?.length ? (
        <ul className="mt-2 list-disc pl-5 text-sm text-red-700">
          {state.errors.map((e, i) => (
            <li key={i}>Řádek {e.line}: {e.message}</li>
          ))}
        </ul>
      ) : null}

      <form action={formAction} className="mt-3">
        <textarea
          name="rows"
          rows={5}
          placeholder={"Jan, Novák, jan@example.cz, 2\nEva, Svobodová, 1"}
          className="w-full rounded-lg border border-black/15 px-3 py-2 font-mono text-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <SubmitButton />
      </form>
    </div>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-2 rounded-lg bg-accent px-5 py-2 font-bold text-white hover:bg-accent/90 disabled:opacity-60"
    >
      {pending ? "Přidávám…" : "Přidat účastníky"}
    </button>
  );
}
