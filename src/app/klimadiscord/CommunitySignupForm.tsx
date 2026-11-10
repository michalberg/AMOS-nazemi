"use client";

import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitCommunitySignup, type CommunitySignupState } from "./actions";
import {
  COMMUNITY_GDPR_TEXT,
  GDPR_POLICY_URL,
  NEWSLETTER_CONSENT_TEXT,
  NEWSLETTER_GDPR_TEXT,
} from "@/lib/constants";
import { AGE_CATEGORY_LABELS } from "@/lib/types";

const initialState: CommunitySignupState = { ok: false };
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

function SubmitButton({ hasInvite }: { hasInvite: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-accent px-5 py-3 font-bold text-white transition hover:bg-accent/90 disabled:opacity-60"
    >
      {pending ? "Odesílám…" : hasInvite ? "Registrovat a pokračovat na Discord" : "Registrovat"}
    </button>
  );
}

export default function CommunitySignupForm({
  title,
  hasInvite,
  newsletter,
}: {
  title: string;
  hasInvite: boolean;
  newsletter: boolean;
}) {
  const [state, formAction] = useFormState(submitCommunitySignup, initialState);
  const [utm, setUtm] = useState<Record<string, string>>({});

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    for (const k of UTM_KEYS) {
      const v = p.get(k);
      if (v) found[k] = v;
    }
    setUtm(found);
  }, []);

  // Bez pozvánky (ještě nedoplněná) se registrace jen uloží a zobrazí poděkování.
  if (state.ok) {
    return (
      <div className="text-center">
        <h2 className="text-xl font-bold text-accent">Děkujeme za registraci!</h2>
        <p className="mt-2 text-ink">
          Registraci máme. Pozvánku na vstup do komunity {title} vám pošleme e-mailem.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.error ? (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </div>
      ) : null}

      {/* Honeypot – skryté pole pro boty */}
      <div aria-hidden="true" className="absolute left-[-10000px] h-0 w-0 overflow-hidden">
        <label>
          Web
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {Object.entries(utm).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Jméno *" error={state.fieldErrors?.firstName}>
          <input name="firstName" required autoComplete="given-name" className={inputClass} />
        </Field>
        <Field label="Příjmení *" error={state.fieldErrors?.lastName}>
          <input name="lastName" required autoComplete="family-name" className={inputClass} />
        </Field>
      </div>

      <Field label="E-mail *" error={state.fieldErrors?.email}>
        <input name="email" type="email" required autoComplete="email" className={inputClass} />
      </Field>

      <Field
        label="Uživatelské jméno na Discordu (pokud už účet máte)"
        hint="Pomůže moderátorům vás v komunitě poznat."
        error={state.fieldErrors?.discordName}
      >
        <input name="discordName" className={inputClass} />
      </Field>

      <fieldset>
        <legend className="mb-2 block text-sm font-medium text-ink">
          Věková kategorie *{" "}
          <span className="font-normal text-muted">
            (vyžadují to pravidla poskytovatele grantu, ze kterého je komunita financována)
          </span>
        </legend>
        <div className="space-y-2">
          {([1, 2, 3] as const).map((c) => (
            <label key={c} className="flex items-center gap-2">
              <input type="radio" name="ageCategory" value={c} required className="h-4 w-4" />
              <span>{AGE_CATEGORY_LABELS[c]}</span>
            </label>
          ))}
        </div>
        {state.fieldErrors?.ageCategory ? (
          <p role="alert" className="mt-1 text-sm text-red-600">
            Vyberte věkovou kategorii.
          </p>
        ) : null}
      </fieldset>

      <p className="text-xs text-muted">Registrace je určena osobám od 15 let.</p>

      {newsletter ? (
        <div className="rounded-lg bg-surface p-4">
          <label className="flex items-start gap-3">
            <input type="checkbox" name="newsletterConsent" className="mt-1 h-5 w-5" />
            <span className="text-base font-medium text-ink">
              {NEWSLETTER_CONSENT_TEXT}
              <span className="mt-1 block text-xs font-normal text-muted">{NEWSLETTER_GDPR_TEXT}</span>
            </span>
          </label>
        </div>
      ) : null}

      <p className="text-xs leading-relaxed text-muted">
        {COMMUNITY_GDPR_TEXT}{" "}
        <a href={GDPR_POLICY_URL} target="_blank" rel="noopener noreferrer" className="text-accent underline">
          Zásady zpracování a ochrany osobních údajů
        </a>
        .
      </p>

      <SubmitButton hasInvite={hasInvite} />
    </form>
  );
}

const inputClass =
  "w-full rounded-lg border border-black/15 px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
      {error ? (
        <span role="alert" className="mt-1 block text-sm text-red-600">
          {error}
        </span>
      ) : null}
    </label>
  );
}
