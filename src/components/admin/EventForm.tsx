"use client";

import { useRef, useState, useTransition } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { fetchEventMetadataAction, type EventFormState } from "@/app/admin/(dashboard)/actions";
import {
  AGE_TARGET_GROUP_LABELS,
  EVENT_TYPES,
  RECORDING_URL_EVENT_TYPES,
  type AgeTargetGroup,
  type EventDoc,
  type EventType,
} from "@/lib/types";
import {
  defaultConfirmationEmail,
  defaultSubstituteEmail,
  EVENT_NAME_TOKEN,
} from "@/lib/constants";
import {
  checkDuration,
  eventDurationMinutes,
  formatDurationRange,
  getOutput,
  hasMultipleSeriesRuns,
  outputDisplayName,
} from "@/lib/zpp";
import { slugify } from "@/lib/utils";
import { ORGANIZATION } from "@/config/organizace";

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
  const [eventType, setEventType] = useState<EventType>(event?.eventType ?? EVENT_TYPES[0]);
  const [isOnline, setIsOnline] = useState(event?.isOnline ?? false);
  const [startTime, setStartTime] = useState(event?.startTime ?? "");
  const [endTime, setEndTime] = useState(event?.endTime ?? "");
  const output = getOutput(eventType);
  const duration = eventDurationMinutes({ startTime, endTime });
  const durationCheck = output && duration !== null ? checkDuration(output, duration) : null;
  const isWebinar = output?.sdpKind === "webinare";
  const [confirmTouched, setConfirmTouched] = useState(isEdit);
  const formMismatch =
    output && output.form !== "hybridni" && (output.form === "online") !== isOnline;

  const confirmRef = useRef<HTMLTextAreaElement>(null);
  const substituteRef = useRef<HTMLTextAreaElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const locationRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const moreInfoRef = useRef<HTMLInputElement>(null);
  const ogImageRef = useRef<HTMLInputElement>(null);

  // Načtení údajů ze stránky akce na webu (jen u nové akce).
  const [sourceUrl, setSourceUrl] = useState("");
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetchInfo, setFetchInfo] = useState<string | null>(null);
  const [fetching, startFetching] = useTransition();

  function loadFromUrl() {
    const url = sourceUrl.trim();
    if (!url) {
      setFetchError("Nejdřív vyplňte adresu stránky akce.");
      return;
    }
    setFetchError(null);
    setFetchInfo(null);
    startFetching(async () => {
      const r = await fetchEventMetadataAction(url);
      if (!r.ok) {
        setFetchError(r.error ?? "Data se nepodařilo načíst.");
        return;
      }
      const filled: string[] = [];
      if (r.name) {
        setName(r.name);
        // Stejně pojmenované akce (opakované termíny) odliší datum v adrese.
        if (!slugTouched) setSlug(slugify(r.date ? `${r.name} ${r.date}` : r.name));
        filled.push("název");
      }
      if (r.date && dateRef.current) {
        dateRef.current.value = r.date;
        filled.push("datum");
      }
      if (r.endDate && endDateRef.current) endDateRef.current.value = r.endDate;
      if (r.startTime) {
        setStartTime(r.startTime);
        filled.push("začátek");
      }
      if (r.endTime) {
        setEndTime(r.endTime);
        filled.push("konec");
      }
      if (r.location && locationRef.current) {
        locationRef.current.value = r.location;
        filled.push("místo");
      }
      if (r.description && descriptionRef.current) {
        descriptionRef.current.value = r.description;
        filled.push("popis");
      }
      if (r.image && ogImageRef.current && !ogImageRef.current.value) {
        ogImageRef.current.value = r.image;
        filled.push("obrázek pro sdílení");
      }
      if (moreInfoRef.current && !moreInfoRef.current.value) moreInfoRef.current.value = url;
      setFetchInfo(
        filled.length
          ? `Doplněno: ${filled.join(", ")}. Zkontrolujte typ akce, kapacitu a ostatní údaje.`
          : "Stránka se načetla, ale údaje o akci se na ní nenašly."
      );
    });
  }

  function onNameChange(v: string) {
    setName(v);
    if (!slugTouched) setSlug(slugify(v));
  }

  return (
    <form action={formAction} className="space-y-6">
      {state.error ? (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</div>
      ) : null}

      {!isEdit ? (
        <Section title="Načíst ze stránky akce">
          <Field
            label="Adresa stránky akce (volitelné)"
            hint="Např. https://nazemi.cz/kalendar/… Načte se název, datum, čas, místo a popis; formulář pak zkontrolujte a doplňte."
          >
            <div className="flex gap-2">
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    loadFromUrl();
                  }
                }}
                placeholder="https://…"
                className={inputClass}
              />
              <button
                type="button"
                onClick={loadFromUrl}
                disabled={fetching}
                className="shrink-0 rounded-lg border border-accent px-3 py-2 text-sm font-medium text-accent hover:bg-accent/5 disabled:opacity-60"
              >
                {fetching ? "Načítám…" : "Načíst data"}
              </button>
            </div>
            {fetchError ? <p className="mt-1 text-sm text-red-600">{fetchError}</p> : null}
            {fetchInfo ? <p className="mt-1 text-sm text-ink">{fetchInfo}</p> : null}
          </Field>
        </Section>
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
          <Field
            label="Typ akce – výstup dle ZPP *"
            error={state.fieldErrors?.eventType}
            hint="Podle výstupu se doplní „Druh a číslo výstupu“ na prezenční listinu a zařazení do indikátorů a SDP."
          >
            <select
              name="eventType"
              value={eventType}
              onChange={(e) => {
                const next = e.target.value as EventType;
                setEventType(next);
                // U nové akce s neupraveným textem přepnout výchozí e-mail (webinář = věta o záznamu).
                if (!confirmTouched && confirmRef.current) {
                  confirmRef.current.value = defaultConfirmationEmail(getOutput(next)?.sdpKind === "webinare");
                }
              }}
              className={inputClass}
            >
              {EVENT_TYPES.map((t) => {
                const o = getOutput(t);
                return (
                  <option key={t} value={t}>
                    {o ? outputDisplayName(o) : t}
                  </option>
                );
              })}
            </select>
          </Field>
          <Field
            label="URL přihlášky na webu"
            error={state.fieldErrors?.slug}
            hint={`Vyplní se samo podle názvu: ${ORGANIZATION.baseUrl.replace(/^https?:\/\//, "")}/akce/${slug || "…"}. Měnit ho není potřeba, jen pokud chcete kratší URL (bez diakritiky a mezer).`}
          >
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
          <Field label={output?.multiDay ? "Datum začátku *" : "Datum *"} error={state.fieldErrors?.date}>
            <input ref={dateRef} type="date" name="date" defaultValue={event?.date} required className={inputClass} />
          </Field>
          <Field label="Začátek *" error={state.fieldErrors?.startTime}>
            <input
              type="time"
              name="startTime"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
              className={inputClass}
            />
          </Field>
          <Field label="Konec" error={state.fieldErrors?.endTime}>
            <input
              type="time"
              name="endTime"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
        {output?.multiDay ? (
          <Field
            label="Datum konce (poslední den akce)"
            error={state.fieldErrors?.endDate}
            hint="Vícedenní akce se do indikátoru 510 172 započítá až k tomuto datu, tj. po skončení."
          >
            <input ref={endDateRef} type="date" name="endDate" defaultValue={event?.endDate ?? ""} className={inputClass} />
          </Field>
        ) : null}
        {output?.durationMinutes ? (
          <p
            className={`-mt-2 text-xs ${durationCheck && durationCheck !== "ok" ? "text-amber-700" : "text-muted"}`}
          >
            Rozsah dle ZPP: {formatDurationRange(output)}
            {duration !== null ? ` · tato akce: ${duration} min` : " · vyplňte konec akce"}
            {durationCheck === "kratsi"
              ? " – akce je kratší, než stanoví ZPP. ŘO ji nemusí uznat, upravte čas nebo požádejte o změnu."
              : durationCheck === "delsi"
                ? " – akce je delší, než stanoví ZPP."
                : ""}
          </p>
        ) : null}

        <Field label="Místo konání *" error={state.fieldErrors?.location}>
          <input ref={locationRef} name="location" defaultValue={event?.location} required className={inputClass} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isOnline"
            checked={isOnline}
            onChange={(e) => setIsOnline(e.target.checked)}
            className="h-4 w-4"
          />
          Akce probíhá online
        </label>
        {formMismatch ? (
          <p className="-mt-2 text-xs text-amber-700">
            Podle ZPP má tento výstup formu {output?.form === "online" ? "online" : "prezenční"}. Při
            jiné formě je potřeba změnové řízení v ISKP21+.
          </p>
        ) : null}
        {output && hasMultipleSeriesRuns(output) ? (
          <Field
            label="Běh série *"
            hint={`ZPP počítá s ${output.runs} běhy po ${output.unitsPerRun} (${output.unitLabel}). Každý dokončený běh je 1 akce v indikátoru 510 172.`}
          >
            <select name="seriesRun" defaultValue={event?.seriesRun ?? 1} className={inputClass}>
              {Array.from({ length: output.runs }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}. běh
                </option>
              ))}
            </select>
          </Field>
        ) : null}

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
            ref={descriptionRef}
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
          <input ref={moreInfoRef} name="moreInfoUrl" type="url" defaultValue={event?.moreInfoUrl ?? ""} className={inputClass} placeholder="https://…" />
        </Field>
        {RECORDING_URL_EVENT_TYPES.includes(eventType) ? (
          <Field label="URL záznamu (volitelné)" error={state.fieldErrors?.recordingUrl}>
            <input name="recordingUrl" type="url" defaultValue={event?.recordingUrl ?? ""} className={inputClass} placeholder="https://…" />
          </Field>
        ) : null}
        <Field
          label="Cílová věková skupina (SDP OPJAK_RgŠ29) *"
          error={state.fieldErrors?.ageTargetGroup}
          hint="Na jakou věkovou skupinu je akce zaměřená – nezávisle na věku jednotlivých účastníků."
        >
          {/* key: u nové akce se po změně typu předvyplní výchozí skupina
              nového výstupu (jinak by zůstala skupina prvního typu v seznamu). */}
          <select
            key={event ? event.id : eventType}
            name="ageTargetGroup"
            defaultValue={event?.ageTargetGroup ?? output?.defaultAgeTargetGroup ?? ""}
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
        {!isOnline ? (
          <Field
            label="Počet podpisů na prezenční listině (vyplňte po akci)"
            error={state.fieldErrors?.signedCount}
            hint="Slouží ke kontrole před ZoR – počet musí sedět s počtem účastníků v AMOS."
          >
            <input
              type="text"
              inputMode="numeric"
              name="signedCount"
              defaultValue={event?.signedCount ?? ""}
              className={inputClass}
            />
          </Field>
        ) : null}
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
                Úplně uzavře registraci – nelze se přihlásit ani jako náhradník, stránka akce
                ukáže, že je naplněná. Přebíjí volbu „Pouze náhradníci“. Použijte i u akcí bez vlastní registrace
                (festival, škola, akce jiného pořadatele): účastníky pak doplníte po akci
                z prezenční listiny.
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

        <Field label="Obrázek pro náhled při sdílení (volitelné)" error={state.fieldErrors?.ogImageUrl} hint="URL obrázku, který se ukáže při sdílení odkazu na akci na sociálních sítích. Při načtení ze stránky akce se doplní sám.">
          <input ref={ogImageRef} name="ogImageUrl" type="url" defaultValue={event?.ogImageUrl ?? ""} className={inputClass} placeholder="https://…" />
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
            defaultValue={event?.confirmationEmailText ?? defaultConfirmationEmail(isWebinar)}
            onChange={() => setConfirmTouched(true)}
            className={inputClass}
          />
          <DefaultBtn onClick={() => confirmRef.current && (confirmRef.current.value = defaultConfirmationEmail(isWebinar))} />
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
            <li>Účastníci: „Potvrzení přihlášky na akci <em>{name || EVENT_NAME_TOKEN}</em>“</li>
            <li>Náhradníci: „Informace o přihlášce na akci <em>{name || EVENT_NAME_TOKEN}</em> jako náhradník“</li>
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
