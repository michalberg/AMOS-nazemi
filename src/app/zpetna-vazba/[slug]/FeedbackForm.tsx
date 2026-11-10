"use client";

import { useEffect, useRef } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitFeedback, type FeedbackState } from "./actions";
import {
  FEEDBACK_SCALE_QUESTIONS,
  FEEDBACK_TEXT_QUESTIONS,
  GDPR_POLICY_URL,
  NEWSLETTER_CONSENT_TEXT,
  NEWSLETTER_GDPR_TEXT,
} from "@/lib/constants";

const initial: FeedbackState = { ok: false };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-accent px-5 py-3 font-bold text-white transition hover:bg-accent/90 disabled:opacity-60"
    >
      {pending ? "Odesílám…" : "Odeslat zpětnou vazbu"}
    </button>
  );
}

function ScaleField({
  q,
  index,
  error,
}: {
  q: { key: string; text: string; low: string; high: string };
  index: number;
  error?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 block text-sm font-medium text-ink">
        {index}. {q.text} *
      </legend>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="flex-1 cursor-pointer">
            <input type="radio" name={q.key} value={n} required className="peer sr-only" />
            <div className="flex h-12 items-center justify-center rounded-lg border border-black/15 text-base font-medium text-ink transition hover:border-accent peer-checked:border-accent peer-checked:bg-accent peer-checked:font-bold peer-checked:text-white">
              {n}
            </div>
          </label>
        ))}
      </div>
      <div className="mt-1 flex justify-between gap-3 text-xs text-muted">
        <span>1 = {q.low}</span>
        <span className="text-right">5 = {q.high}</span>
      </div>
      {error ? <p role="alert" className="mt-1 text-sm text-red-600">{error}</p> : null}
    </fieldset>
  );
}

export default function FeedbackForm({ slug, newsletter }: { slug: string; newsletter: boolean }) {
  const [state, formAction] = useFormState(submitFeedback, initial);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state]);

  if (state.ok) {
    return (
      <div className="rounded-xl bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-accent">Děkujeme za zpětnou vazbu!</h2>
        <p className="mt-2 text-ink">Vaše odpovědi nám pomáhají akce zlepšovat.</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="slug" value={slug} />
      {/* Honeypot proti botům – skryté, lidé nevyplní. */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.error ? (
        <div ref={errorRef} role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </div>
      ) : null}

      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-dark">Oddíl 1: Zpětná vazba</h2>
        <p className="text-sm text-muted">
          Zabere 2 minuty. Vaše odpovědi v tomto oddílu jsou <strong>anonymní</strong>.
        </p>

        <div className="mt-5 space-y-6">
          {FEEDBACK_SCALE_QUESTIONS.map((q, i) => (
            <ScaleField key={q.key} q={q} index={i + 1} error={state.fieldErrors?.[q.key]} />
          ))}

          {FEEDBACK_TEXT_QUESTIONS.map((q, i) => (
            <label key={q.key} className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                {FEEDBACK_SCALE_QUESTIONS.length + i + 1}. {q.text}{" "}
                <span className="font-normal text-muted">(nepovinné)</span>
              </span>
              <textarea name={q.key} rows={3} className={inputClass} />
            </label>
          ))}
        </div>
      </section>

      {/* Oddíl 2 slouží jen k přihlášení k newsletteru – bez Ecomailu se nezobrazuje. */}
      {newsletter ? (
      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-dark">Oddíl 2: Chcete s námi zůstat v kontaktu?</h2>
        <p className="text-sm text-muted">Nepovinné – tato část už není anonymní.</p>
        <p className="mt-3 text-sm text-ink">
          Rádi vás přednostně pozveme na další akce nebo vám pošleme zajímavé materiály z naší dílny.
        </p>

        <label className="mt-3 block">
          <span className="mb-1 block text-sm font-medium text-ink">Váš e-mail</span>
          <input name="email" type="email" className={inputClass} placeholder="vas@email.cz" />
          {state.fieldErrors?.email ? (
            <span className="mt-1 block text-sm text-red-600">{state.fieldErrors.email}</span>
          ) : null}
        </label>

        <div className="mt-3 rounded-lg bg-surface p-4">
          <label className="flex items-start gap-3">
            <input type="checkbox" name="newsletterConsent" className="mt-1 h-5 w-5" />
            <span className="text-base font-medium text-ink">
              {NEWSLETTER_CONSENT_TEXT}
              <span className="mt-1 block text-xs font-normal text-muted">
                {NEWSLETTER_GDPR_TEXT}{" "}
                <a href={GDPR_POLICY_URL} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                  Zásady zpracování a ochrany osobních údajů
                </a>
                .
              </span>
            </span>
          </label>
        </div>
      </section>
      ) : null}

      <SubmitButton />
    </form>
  );
}

const inputClass =
  "w-full rounded-lg border border-black/15 px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";
