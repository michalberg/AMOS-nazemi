"use client";

import { useFormState, useFormStatus } from "react-dom";
import { sendBulkEmailAction, type SendEmailState } from "../../actions";

const initial: SendEmailState = { ok: false };

export default function SendEmailForm({
  eventId,
  defaultSubject,
}: {
  eventId: string;
  defaultSubject: string;
}) {
  const action = sendBulkEmailAction.bind(null, eventId);
  const [state, formAction] = useFormState(action, initial);

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <h2 className="font-bold text-dark">Hromadný e-mail před akcí</h2>
      <p className="mt-1 text-sm text-muted">
        Pošle e-mail vybraným přihlášeným. Volitelně přidá odkaz pro zrušení účasti.
      </p>

      {state.ok ? (
        <div className="mt-3 space-y-2">
          <p
            className={`rounded-lg p-3 text-sm ${
              state.failed && state.failed.length > 0 ? "bg-amber-50 text-amber-900" : "bg-green-50 text-green-800"
            }`}
          >
            E-mail odeslán {state.sent} příjemcům.
            {state.failed && state.failed.length > 0
              ? ` Neodesláno: ${state.failed.length}.`
              : null}
            {state.skipped ? ` Přeskočeno bez e-mailu: ${state.skipped}.` : ""}
          </p>
          {state.failed && state.failed.length > 0 ? (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              <p className="font-medium">Neodeslané adresy:</p>
              <ul className="mt-1 list-inside list-disc">
                {state.failed.map((email) => (
                  <li key={email}>{email}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
      {state.error ? (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>
      ) : null}

      <form action={formAction} className="mt-3 space-y-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">Komu poslat</label>
          <select name="audience" defaultValue="all" className={inputClass}>
            <option value="all">Všem přihlášeným (účastníci i náhradníci)</option>
            <option value="participants">Jen účastníkům</option>
            <option value="substitutes">Jen náhradníkům</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">Předmět</label>
          <input name="subject" defaultValue={defaultSubject} required className={inputClass} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">Text e-mailu</label>
          <textarea name="body" rows={6} required className={inputClass} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="includeCancel" defaultChecked className="h-4 w-4" />
          Přidat na konec odkaz pro zrušení účasti
        </label>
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
      className="rounded-lg bg-accent px-5 py-2 font-bold text-white hover:bg-accent/90 disabled:opacity-60"
    >
      {pending ? "Odesílám…" : "Odeslat e-mail"}
    </button>
  );
}

const inputClass =
  "w-full rounded-lg border border-black/15 px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";
