"use client";

import { useFormState, useFormStatus } from "react-dom";
import { sendTestEmailAction, type TestEmailState } from "../../actions";

const initial: TestEmailState = { ok: false };

/** Před hromadným odesláním ověří, že přihlášení k odesílací schránce funguje. */
export default function TestEmailButton() {
  const [state, formAction] = useFormState(sendTestEmailAction, initial);

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <h2 className="font-bold text-dark">Kontrola odesílání e-mailů</h2>
      <p className="mt-1 text-sm text-muted">
        Před hromadným e-mailem ověřte, že odesílání funguje. Zkušební e-mail přijde na vaši adresu a na adresy nastavené v systému.
      </p>
      {state.message ? (
        <p
          className={`mt-3 rounded-lg p-3 text-sm ${
            state.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"
          }`}
        >
          {state.message}
        </p>
      ) : null}
      <form action={formAction} className="mt-3">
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
      className="rounded-lg border border-accent px-5 py-2 font-bold text-accent hover:bg-accent/5 disabled:opacity-60"
    >
      {pending ? "Ověřuji…" : "Otestovat odesílání"}
    </button>
  );
}
