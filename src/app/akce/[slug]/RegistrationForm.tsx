"use client";

import { useEffect, useRef, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitRegistration, type SubmitState } from "./actions";
import {
  GDPR_POLICY_URL,
  GDPR_TEXT,
  GDPR_TEXT_GENERIC,
  NEWSLETTER_CONSENT_TEXT,
  NEWSLETTER_GDPR_TEXT,
} from "@/lib/constants";
import { AGE_CATEGORY_LABELS } from "@/lib/types";
import { ORGANIZATION, baseUrl } from "@/config/organizace";

const initialState: SubmitState = { ok: false };

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

export interface RegistrationFormProps {
  slug: string;
  closed: boolean;
  closedReason?: "full" | "deadline";
  full: boolean;
  deadlineText?: string;
  isOpjak: boolean;
  newsletter: boolean; // nabízet souhlas s newsletterem (jen když je nastavený Ecomail)
  eventName: string;
  eventDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime?: string; // HH:mm
  locationText: string;
}

function SubmitButton({ full }: { full: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-accent px-5 py-3 font-bold text-white transition hover:bg-accent/90 disabled:opacity-60"
    >
      {pending
        ? "Odesílám…"
        : full
          ? "Přihlásit se jako náhradník/náhradnice"
          : "Odeslat přihlášku"}
    </button>
  );
}

export default function RegistrationForm(props: RegistrationFormProps) {
  const { slug, closed, closedReason, full, deadlineText, isOpjak, newsletter } = props;
  const [state, formAction] = useFormState(submitRegistration, initialState);
  const [utm, setUtm] = useState<Record<string, string>>({});
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    for (const k of UTM_KEYS) {
      const v = p.get(k);
      if (v) found[k] = v;
    }
    setUtm(found);
  }, []);

  // Po neúspěšném odeslání odroluj na chybu (hl. na mobilu)
  useEffect(() => {
    if (state.error) {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state]);

  if (state.ok) {
    return <SuccessState status={state.status} {...props} />;
  }

  if (closed) {
    const isFullClosed = closedReason === "full";
    return (
      <div className="text-center">
        <h2 className="text-xl font-bold text-dark">
          {isFullClosed ? "Akce je plně obsazená" : "Registrace je uzavřená"}
        </h2>
        <p className="mt-2 text-muted">
          {isFullClosed
            ? "Kapacita akce je naplněná a registrace je uzavřená."
            : "Přihlašování na tuto akci již bylo ukončeno."}
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="slug" value={slug} />
      {UTM_KEYS.map((k) => (
        <input key={k} type="hidden" name={k} value={utm[k] ?? ""} />
      ))}
      {/* Honeypot proti botům – skryté, lidé nevyplní. Nesmí být type=hidden,
          aby ho boti viděli jako běžné pole. */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div>
        <h2 className="text-xl font-bold text-dark">
          {full ? "Přihlášení jako náhradník/náhradnice" : "Vyplňte přihlášku"}
        </h2>
        {deadlineText ? (
          <p className="mt-2 text-sm text-muted">
            Registrace je možná do <span className="font-medium text-ink">{deadlineText}</span>.
          </p>
        ) : null}
      </div>

      {full ? (
        <div className="rounded-lg bg-surface p-4 text-sm text-ink">
          <strong>Kapacita byla naplněna.</strong> Přihlásit se můžete jako
          náhradník/náhradnice – pokud se místo uvolní, ozveme se vám e-mailem.
        </div>
      ) : null}

      {state.error ? (
        <div ref={errorRef} role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Jméno *" error={state.fieldErrors?.firstName} errorId="err-firstName">
          <input
            name="firstName"
            required
            className={inputClass}
            autoComplete="given-name"
            aria-invalid={!!state.fieldErrors?.firstName}
            aria-describedby="err-firstName"
          />
        </Field>
        <Field label="Příjmení *" error={state.fieldErrors?.lastName} errorId="err-lastName">
          <input
            name="lastName"
            required
            className={inputClass}
            autoComplete="family-name"
            aria-invalid={!!state.fieldErrors?.lastName}
            aria-describedby="err-lastName"
          />
        </Field>
      </div>

      <Field label="E-mail *" error={state.fieldErrors?.email} errorId="err-email">
        <input
          name="email"
          type="email"
          required
          className={inputClass}
          autoComplete="email"
          aria-invalid={!!state.fieldErrors?.email}
          aria-describedby="err-email"
        />
      </Field>

      <Field
        label="Více o vás (nepovinné)"
        hint="Napište, odkud jste, zda působíte v nějaké organizaci a co od akce čekáte. Znát účastníky a účastnice předem je pro nás velmi cenné."
        error={state.fieldErrors?.aboutYou}
        errorId="err-aboutYou"
      >
        <textarea
          name="aboutYou"
          rows={3}
          className={inputClass}
          placeholder="Nepovinné…"
        />
      </Field>

      <fieldset>
        <legend className="mb-2 block text-sm font-medium text-ink">
          Věková kategorie *{" "}
          {isOpjak ? (
            <span className="font-normal text-muted">
              (vyžadují to pravidla poskytovatele grantu, ze kterého je akce financována)
            </span>
          ) : null}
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
            {state.fieldErrors.ageCategory}
          </p>
        ) : null}
      </fieldset>

      {newsletter ? (
        <div className="rounded-lg bg-surface p-4">
          <label className="flex items-start gap-3">
            <input type="checkbox" name="newsletterConsent" className="mt-1 h-5 w-5" />
            <span className="text-base font-medium text-ink">
              {NEWSLETTER_CONSENT_TEXT}
              <span className="mt-1 block text-xs font-normal text-muted">
                {NEWSLETTER_GDPR_TEXT}
              </span>
            </span>
          </label>
        </div>
      ) : null}

      <p className="text-xs leading-relaxed text-muted">
        {isOpjak ? GDPR_TEXT : GDPR_TEXT_GENERIC}{" "}
        <a
          href={GDPR_POLICY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline"
        >
          Zásady zpracování a ochrany osobních údajů
        </a>
        .
      </p>

      <div>
        <SubmitButton full={full} />
        <p className="mt-2 text-center text-xs text-muted">
          <span className="text-red-600">*</span> Povinné pole. Po odeslání vám obratem
          přijde potvrzení e-mailem.
        </p>
      </div>
    </form>
  );
}

function SuccessState({
  status,
  eventName,
  eventDate,
  startTime,
  endTime,
  locationText,
}: { status?: "participant" | "substitute" } & RegistrationFormProps) {
  const isSub = status === "substitute";
  return (
    <div className="text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>
      <h2 className="text-xl font-bold text-accent">
        {isSub ? "Jste zapsáni jako náhradník/náhradnice" : "Přihláška odeslána!"}
      </h2>
      <p className="mt-2 text-ink">
        {isSub
          ? `Kapacita akce „${eventName}" je naplněná, evidujeme vás jako náhradníka/náhradnici. Pokud se místo uvolní, ozveme se vám e-mailem.`
          : `Děkujeme za přihlášení na akci „${eventName}". Potvrzení jsme vám poslali e-mailem.`}
      </p>
      {!isSub ? (
        <div className="mt-4">
          <p className="mb-2 text-sm font-medium text-ink">Přidat do kalendáře:</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href={googleCalUrl({ eventName, eventDate, startTime, endTime, locationText })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-accent px-4 py-2 text-sm font-medium text-accent transition hover:bg-accent/5"
            >
              <CalIcon /> Google kalendář
            </a>
            <button
              onClick={() =>
                downloadIcs({ eventName, eventDate, startTime, endTime, locationText })
              }
              className="inline-flex items-center gap-2 rounded-lg border border-accent px-4 py-2 text-sm font-medium text-accent transition hover:bg-accent/5"
            >
              <CalIcon /> Soubor .ics (Apple, Outlook…)
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// --- .ics export ---
function downloadIcs({
  eventName,
  eventDate,
  startTime,
  endTime,
  locationText,
}: {
  eventName: string;
  eventDate: string;
  startTime: string;
  endTime?: string;
  locationText: string;
}) {
  const { start, end } = calStartEnd(eventDate, startTime, endTime);
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${ORGANIZATION.name}//Akce//CS`,
    "BEGIN:VEVENT",
    `UID:${start}-${Math.abs(hash(eventName))}@${new URL(baseUrl()).host}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${esc(eventName)}`,
    `LOCATION:${esc(locationText)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "akce.ics";
  a.click();
  URL.revokeObjectURL(url);
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
  return h;
}

interface CalArgs {
  eventName: string;
  eventDate: string;
  startTime: string;
  endTime?: string;
  locationText: string;
}

// Vrátí začátek/konec ve formátu YYYYMMDDTHHMMSS (konec = +2 h, pokud není zadán)
function calStartEnd(eventDate: string, startTime: string, endTime?: string) {
  const fmt = (d: string, t: string) => `${d.replace(/-/g, "")}T${t.replace(":", "")}00`;
  const start = fmt(eventDate, startTime);
  let end: string;
  if (endTime) {
    end = fmt(eventDate, endTime);
  } else {
    const d = new Date(`${eventDate}T${startTime}:00`);
    d.setHours(d.getHours() + 2);
    const pad = (n: number) => String(n).padStart(2, "0");
    end = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  }
  return { start, end };
}

function googleCalUrl({ eventName, eventDate, startTime, endTime, locationText }: CalArgs): string {
  const { start, end } = calStartEnd(eventDate, startTime, endTime);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: eventName,
    dates: `${start}/${end}`,
    location: locationText,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function CalIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

const inputClass =
  "w-full rounded-lg border border-black/15 px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";

function Field({
  label,
  error,
  errorId,
  hint,
  children,
}: {
  label: string;
  error?: string;
  errorId?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {hint ? <span className="mb-1 block text-xs text-muted">{hint}</span> : null}
      {children}
      {error ? (
        <span id={errorId} role="alert" className="mt-1 block text-sm text-red-600">
          {error}
        </span>
      ) : null}
    </label>
  );
}
