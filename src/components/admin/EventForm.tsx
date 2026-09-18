"use client";

import { useRef, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import type { EventFormState } from "@/app/admin/(dashboard)/actions";
import {
  AGE_TARGET_GROUP_LABELS,
  EVENT_TYPE_LABELS,
  RECORDING_URL_EVENT_TYPES,
  type AgeTargetGroup,
  type EventDoc,
  type EventType,
} from "@/lib/types";
import {
  DEFAULT_AGE_TARGET_GROUP,
  defaultConfirmationEmail,
  defaultSubstituteEmail,
  EVENT_NAME_TOKEN,
  OUTPUT_TYPES,
} from "@/lib/constants";
import { slugify } from "@/lib/utils";

type Action = (prev: EventFormState, fd: FormData) => Promise<EventFormState>;

const initial: EventFormState = { ok: false };

export default function EventForm({
  action,
  event,
}: {
  action: Action;
  event?: EventDoc;
}) {
  const [state, formAction] = useFormState(action, initial);
  const isEdit = !!event;

  const [name, setName] = useState(event?.name ?? "");
  const [slug, setSlug] = useState(event?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [regClosed, setRegClosed] = useState(event?.registrationClosed ?? false);
  const [subsOnly, setSubsOnly] = useState(event?.substitutesOnly ?? false);
  const [eventType, setEventType] = useState<EventType>(
    event?.eventType ?? "webinar-explaineru"
  );

  const confirmRef = useRef<HTMLTextAreaElement>(null);
  const substituteRef = useRef<HTMLTextAreaElement>(null);

  function onNameChange(v: string) {
    setName(v);
    if (!slugTouched) setSlug(slugify(v));
  }

  return (
    <form action={formAction} className="space-y-6">
      {state.error ? (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</div>
      ) : null}

      <Section title="Základní informace">
        <Field label="Název akce *" error={state.fieldErrors?.name}>
          <input
            name="name"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            required
            className={inputClass}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Typ akce *" error={state.fieldErrors?.eventType}>
            <select
              name="eventType"
              value={eventType}
              onChange={(e) => setEventType(e.target.value as EventType)}
              className={inputClass}
            >
              {(Object.keys(EVENT_TYPE_LABELS) as EventType[]).map((t) => (
                <option key={t} value={t}>
                  {EVENT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="URL slug *" error={state.fieldErrors?.slug} hint="Použije se v adrese /akce/…">
            <input
              name="slug"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugTouched(true);
              }}
              required
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Datum *" error={state.fieldErrors?.date}>
            <input type="date" name="date" defaultValue={event?.date} required className={inputClass} />
          </Field>
          <Field label="Začátek *" error={state.fieldErrors?.startTime}>
            <input type="time" name="startTime" defaultValue={event?.startTime} required className={inputClass} />
          </Field>
          <Field label="Konec (volitelné)" error={state.fieldErrors?.endTime}>
            <input type="time" name="endTime" defaultValue={event?.endTime ?? ""} className={inputClass} />
          </Field>
        </div>

        <Field label="Místo konání *" error={state.fieldErrors?.location}>
          <input name="location" defaultValue={event?.location} required className={inputClass} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isOnline" defaultChecked={event?.isOnline} className="h-4 w-4" />
          Akce probíhá online
        </label>

        <label className="flex items-start gap-3 rounded-lg bg-surface p-3">
          <input type="checkbox" name="isOpjak" defaultChecked={event?.isOpjak !== false} className="mt-1 h-4 w-4" />
          <span className="text-sm text-ink">
            <span className="font-medium">Akce v rámci OP JAK</span>
            <span className="mt-0.5 block text-xs text-muted">
              Zapnuto = na stránce akce i formuláři zpětné vazby se zobrazí loga (EU, MŠMT) a
              texty o spolufinancování. Vypněte u akcí mimo projekt OP JAK.
            </span>
          </span>
        </label>
      </Section>

      <Section title="Detaily">
        <Field
          label="Popis akce"
          error={state.fieldErrors?.descriptionHtml}
          hint="Nový řádek = odřádkování. Bez formátování."
        >
          <textarea
            name="descriptionHtml"
            rows={6}
            defaultValue={event?.descriptionHtml ?? ""}
            placeholder="Popište akci…"
            className={inputClass}
          />
        </Field>
        <Field label="Lektoruje (volitelné)">
          <input name="lecturers" defaultValue={event?.lecturers ?? ""} className={inputClass} />
        </Field>
        <Field label="Odkaz na více informací (volitelné)" error={state.fieldErrors?.moreInfoUrl}>
          <input name="moreInfoUrl" type="url" defaultValue={event?.moreInfoUrl ?? ""} className={inputClass} placeholder="https://…" />
        </Field>
        {RECORDING_URL_EVENT_TYPES.includes(eventType) ? (
          <Field label="URL záznamu (volitelné)" error={state.fieldErrors?.recordingUrl}>
            <input name="recordingUrl" type="url" defaultValue={event?.recordingUrl ?? ""} className={inputClass} placeholder="https://…" />
          </Field>
        ) : null}
        <Field
          label="Druh a číslo výstupu (na prezenční listinu)"
          hint="Vyberte typ výstupu dle projektu OP JAK."
        >
          <select
            name="outputTypeAndNumber"
            defaultValue={event?.outputTypeAndNumber ?? ""}
            className={inputClass}
          >
            <option value="">— nevybráno —</option>
            {OUTPUT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Cílová věková skupina (SDP OPJAK_RgŠ29) *"
          error={state.fieldErrors?.ageTargetGroup}
          hint="Na jakou věkovou skupinu je akce zaměřená – nezávisle na věku jednotlivých účastníků."
        >
          <select
            name="ageTargetGroup"
            defaultValue={event?.ageTargetGroup ?? DEFAULT_AGE_TARGET_GROUP[eventType] ?? ""}
            required
            className={inputClass}
          >
            <option value="" disabled>
              — vyberte —
            </option>
            {(Object.keys(AGE_TARGET_GROUP_LABELS) as AgeTargetGroup[]).map((g) => (
              <option key={g} value={g}>
                {AGE_TARGET_GROUP_LABELS[g]}
              </option>
            ))}
          </select>
        </Field>
      </Section>

      <Section title="Kapacita a registrace">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Limit přihlášek (kapacita akce) *" error={state.fieldErrors?.capacity}>
            <input type="number" name="capacity" min={1} defaultValue={event?.capacity ?? 20} required className={inputClass} />
          </Field>
          <Field
            label="Registrace do (volitelné)"
            hint="Jinak se uzavře hodinu před začátkem akce."
          >
            <input
              type="datetime-local"
              name="registrationDeadline"
              defaultValue={event?.registrationDeadline ? toLocalInput(event.registrationDeadline) : ""}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-start gap-3 rounded-lg bg-surface p-3">
            <input
              type="checkbox"
              name="registrationClosed"
              checked={regClosed}
              onChange={(e) => setRegClosed(e.target.checked)}
              className="mt-1 h-4 w-4"
            />
            <span className="text-sm text-ink">
              <span className="font-medium">Akce již naplněna</span>
              <span className="mt-0.5 block text-xs text-muted">
                Úplně uzavře registraci – nelze se přihlásit ani jako náhradník. Přebíjí volbu
                „Pouze náhradníci".
              </span>
            </span>
          </label>

          <label className={`flex items-start gap-3 rounded-lg bg-surface p-3 ${regClosed ? "opacity-50" : ""}`}>
            <input
              type="checkbox"
              name="substitutesOnly"
              checked={subsOnly && !regClosed}
              disabled={regClosed}
              onChange={(e) => setSubsOnly(e.target.checked)}
              className="mt-1 h-4 w-4"
            />
            <span className="text-sm text-ink">
              <span className="font-medium">Pouze náhradníci</span>
              <span className="mt-0.5 block text-xs text-muted">
                I když kapacita zde v systému není naplněná, formulář bude hlásit naplněnou kapacitu
                a každého nově přihlášeného zařadí jako náhradníka/náhradnici.
              </span>
            </span>
          </label>
        </div>

        <Field label="OG obrázek pro sdílení (volitelné)" error={state.fieldErrors?.ogImageUrl} hint="URL obrázku pro náhled na sociálních sítích.">
          <input name="ogImageUrl" type="url" defaultValue={event?.ogImageUrl ?? ""} className={inputClass} placeholder="https://…" />
        </Field>
      </Section>

      <Section title="Automatické e-maily">
        <p className="rounded-lg bg-surface p-3 text-xs text-muted">
          Zástupný text <code className="rounded bg-white px-1 font-mono text-ink">{EVENT_NAME_TOKEN}</code> se
          při odeslání automaticky nahradí názvem akce. Na konec e-mailu se navíc sám doplní
          odkaz pro odhlášení účasti.
        </p>
        <Field label="Text potvrzovacího e-mailu (účastníci)" error={state.fieldErrors?.confirmationEmailText}>
          <textarea
            ref={confirmRef}
            name="confirmationEmailText"
            rows={5}
            defaultValue={event?.confirmationEmailText ?? defaultConfirmationEmail()}
            className={inputClass}
          />
          <DefaultBtn onClick={() => confirmRef.current && (confirmRef.current.value = defaultConfirmationEmail())} />
        </Field>
        <Field label="Text e-mailu pro náhradníky" error={state.fieldErrors?.substituteEmailText}>
          <textarea
            ref={substituteRef}
            name="substituteEmailText"
            rows={5}
            defaultValue={event?.substituteEmailText ?? defaultSubstituteEmail()}
            className={inputClass}
          />
          <DefaultBtn onClick={() => substituteRef.current && (substituteRef.current.value = defaultSubstituteEmail())} />
        </Field>
        <div className="text-xs text-muted">
          <p>Předmět se generuje automaticky podle názvu akce:</p>
          <ul className="mt-1 list-disc pl-5">
            <li>Účastníci: „Potvrzení přihlášky na akci <em>{name || EVENT_NAME_TOKEN}</em>"</li>
            <li>Náhradníci: „Informace o přihlášce na akci <em>{name || EVENT_NAME_TOKEN}</em> jako náhradník"</li>
          </ul>
        </div>
      </Section>

      <SubmitButton isEdit={isEdit} />
    </form>
  );
}

function DefaultBtn({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mt-1 text-xs text-accent hover:underline">
      Obnovit výchozí text
    </button>
  );
}

function SubmitButton({ isEdit }: { isEdit: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-accent px-6 py-3 font-bold text-white hover:bg-accent/90 disabled:opacity-60"
    >
      {pending ? "Ukládám…" : isEdit ? "Uložit změny" : "Vytvořit akci"}
    </button>
  );
}

const inputClass =
  "w-full rounded-lg border border-black/15 px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-xl bg-white p-6 shadow-sm">
      <legend className="px-1 text-sm font-bold uppercase tracking-wide text-accent">{title}</legend>
      <div className="mt-2 space-y-4">{children}</div>
    </fieldset>
  );
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
      {error ? <span className="mt-1 block text-sm text-red-600">{error}</span> : null}
    </label>
  );
}

// ISO datetime → hodnota pro <input type="datetime-local">
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
