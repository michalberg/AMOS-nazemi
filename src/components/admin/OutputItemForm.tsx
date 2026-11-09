"use client";

import { useState, useTransition } from "react";
import { useFormState, useFormStatus } from "react-dom";
import {
  fetchOutputMetadataAction,
  updateOutputItemAction,
  type OutputItemFormState,
} from "@/app/admin/(dashboard)/actions";
import {
  AGE_TARGET_GROUP_LABELS,
  OUTPUT_SERIES_CODES,
  OUTPUT_SERIES_LABELS,
  OUTPUT_SERIES_TYPES,
  SDP_TOPIC_LABELS,
  type AgeTargetGroup,
  type OutputItemDoc,
  type OutputSeriesType,
  type ReachEntry,
} from "@/lib/types";
import { checkDuration, formatDurationRange, getOutput } from "@/lib/zpp";

type Action = (prev: OutputItemFormState, fd: FormData) => Promise<OutputItemFormState>;

const initial: OutputItemFormState = { ok: false };

const URL_HINTS: Partial<Record<OutputSeriesType, string>> = {
  "graficky-explainer": "Web: https://faktaoklimatu.cz/explainery/…",
  "video-explainer": "YouTube: https://www.youtube.com/watch?v=…",
  podcast: "Podcast: https://2050podcast.cz/epizody/…",
};

// Nápověda k platformám pro dosah/interakce (SDP OPJAK_RgŠ30) dle typu výstupu.
const REACH_PLATFORM_HINTS: Partial<Record<OutputSeriesType, string>> = {
  "graficky-explainer": "např. Google Analytics (zobrazení stránky)",
  "webova-platforma": "např. Google Analytics (zobrazení stránky)",
  "video-explainer": "např. YouTube (zhlédnutí)",
  podcast: "např. Spotify for Creators, Apple Podcasts, YouTube (poslechy)",
};

// Standardní názvy zdrojů dat pro dosah – aby souhrnný dokument k ZoR uváděl
// jednotné, rozpoznatelné názvy zdrojů. Pole zůstává volný text (datalist jen
// napovídá), ať jde zapsat i zdroj mimo tento seznam.
const REACH_SOURCE_OPTIONS = [
  "Google Analytics",
  "YouTube",
  "Spotify for Creators",
  "Apple Podcasts Connect",
];

// Platformy předvyplněné automaticky dle typu výstupu, ať je u nového výstupu
// není potřeba ručně přidávat – jen doplnit počet.
const REACH_DEFAULT_PLATFORMS: Partial<Record<OutputSeriesType, string[]>> = {
  "graficky-explainer": ["Google Analytics"],
  "webova-platforma": ["Google Analytics"],
  "video-explainer": ["YouTube"],
  podcast: ["Spotify for Creators", "Apple Podcasts Connect"],
};

function defaultReachRows(seriesType: OutputSeriesType): ReachEntry[] {
  return (REACH_DEFAULT_PLATFORMS[seriesType] ?? []).map((platform) => ({ platform, count: 0 }));
}

export default function OutputItemForm({
  action,
  item,
  defaultSeriesType,
}: {
  action: Action;
  item?: OutputItemDoc;
  defaultSeriesType?: OutputSeriesType;
}) {
  const [state, formAction] = useFormState(action, initial);
  const isEdit = !!item;

  const [seriesType, setSeriesType] = useState<OutputSeriesType>(
    item?.seriesType ?? defaultSeriesType ?? "graficky-explainer"
  );
  const [url, setUrl] = useState(item?.url ?? "");
  const [title, setTitle] = useState(item?.title ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [author, setAuthor] = useState(item?.author ?? "");
  const [date, setDate] = useState(item?.date ?? "");
  const [duration, setDuration] = useState<string>(
    item?.durationMinutes ? String(item.durationMinutes) : ""
  );
  const [reach, setReach] = useState<ReachEntry[]>(item?.reach ?? defaultReachRows(seriesType));
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetching, startFetching] = useTransition();

  function addReachRow() {
    setReach((r) => [...r, { platform: "", count: 0 }]);
  }
  function updateReachRow(i: number, patch: Partial<ReachEntry>) {
    setReach((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  }
  function removeReachRow(i: number) {
    setReach((r) => r.filter((_, idx) => idx !== i));
  }

  function loadMetadata() {
    if (!url.trim()) {
      setFetchError("Nejdřív vyplňte URL.");
      return;
    }
    setFetchError(null);
    startFetching(async () => {
      const result = await fetchOutputMetadataAction(url.trim(), seriesType);
      if (!result.ok) {
        setFetchError(result.error ?? "Data se nepodařilo načíst.");
        return;
      }
      if (result.title) setTitle(result.title);
      if (result.description) setDescription(result.description);
      if (result.author) setAuthor(result.author);
      if (result.date) setDate(result.date);
      if (result.durationMinutes) setDuration(String(result.durationMinutes));
      if (result.youtubeViews !== undefined) {
        const views = result.youtubeViews;
        const isYt = (p: string) => p.trim().toLowerCase() === "youtube";
        setReach((rows) =>
          rows.some((r) => isYt(r.platform))
            ? rows.map((r) => (isYt(r.platform) ? { ...r, count: views } : r))
            : [...rows, { platform: "YouTube", count: views }]
        );
      }
    });
  }

  return (
    <form action={formAction} className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
      {state.error ? (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</div>
      ) : null}

      <Field
        label="URL *"
        error={state.fieldErrors?.url}
        hint={`${URL_HINTS[seriesType] ?? ""} Podle URL se zkusí načíst název, popis, autor, datum a u videa/podcastu i délka (u YouTube i počet zhlédnutí).`}
      >
        <div className="flex gap-2">
          <input
            name="url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            placeholder="https://…"
            className={inputClass}
          />
          <button
            type="button"
            onClick={loadMetadata}
            disabled={fetching}
            className="shrink-0 rounded-lg border border-accent px-3 py-2 text-sm font-medium text-accent hover:bg-accent/5 disabled:opacity-60"
          >
            {fetching ? "Načítám…" : "Načíst data"}
          </button>
        </div>
        {fetchError ? <p className="mt-1 text-sm text-red-600">{fetchError}</p> : null}
      </Field>

      <Field label="Typ výstupu *" error={state.fieldErrors?.seriesType}>
        <select
          name="seriesType"
          value={seriesType}
          onChange={(e) => {
            const next = e.target.value as OutputSeriesType;
            setSeriesType(next);
            setReach(defaultReachRows(next));
          }}
          className={inputClass}
        >
          {OUTPUT_SERIES_TYPES.map((t) => (
            <option key={t} value={t}>
              {OUTPUT_SERIES_LABELS[t]} ({OUTPUT_SERIES_CODES[t]})
            </option>
          ))}
        </select>
      </Field>

      <Field label="Název *" error={state.fieldErrors?.title}>
        <input
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className={inputClass}
        />
      </Field>

      <Field label="Popis *" error={state.fieldErrors?.description}>
        <textarea
          name="description"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Autor/autoři *" error={state.fieldErrors?.author}>
          <input
            name="author"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            required
            className={inputClass}
          />
        </Field>
        <Field label="Datum *" error={state.fieldErrors?.date}>
          <input
            type="date"
            name="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className={inputClass}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <DurationField
          seriesType={seriesType}
          value={duration}
          onChange={setDuration}
          error={state.fieldErrors?.durationMinutes}
        />
        <Field
          label="Cílová věková skupina (SDP OPJAK_RgŠ29) *"
          error={state.fieldErrors?.ageTargetGroup}
        >
          <select
            name="ageTargetGroup"
            defaultValue={item?.ageTargetGroup ?? ""}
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
      </div>

      <Field
        label="Dosah / interakce po platformách (SDP OPJAK_RgŠ30)"
        error={state.fieldErrors?.reach}
        hint={REACH_PLATFORM_HINTS[seriesType]}
      >
        <div className="space-y-2">
          {reach.map((r, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={r.platform}
                onChange={(e) => updateReachRow(i, { platform: e.target.value })}
                placeholder="Zdroj (platforma)"
                list="reach-source-options"
                className={inputClass}
              />
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={r.count}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "");
                  updateReachRow(i, { count: digits === "" ? 0 : Number(digits) });
                }}
                onFocus={(e) => e.target.select()}
                placeholder="Počet"
                className={`${inputClass} w-32`}
              />
              <button
                type="button"
                onClick={() => removeReachRow(i)}
                className="shrink-0 rounded-lg border border-black/15 px-3 py-2 text-sm text-muted hover:bg-surface"
              >
                Odebrat
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addReachRow}
            className="text-sm text-accent hover:underline"
          >
            + Přidat platformu
          </button>
        </div>
        <datalist id="reach-source-options">
          {REACH_SOURCE_OPTIONS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <input type="hidden" name="reach" value={JSON.stringify(reach)} readOnly />
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton isEdit={isEdit} />
        {!isEdit && state.duplicate ? (
          <OverwriteButton duplicateId={state.duplicate.id} />
        ) : null}
      </div>
    </form>
  );
}

// Délka dílu – jen u výstupů, kde ZPP stanoví rozsah (podcast, video). Téma
// (RgŠ27) se už nezadává u dílu, bere se ze série v config/projekt.ts.
function DurationField({
  seriesType,
  value,
  onChange,
  error,
}: {
  seriesType: OutputSeriesType;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const output = getOutput(seriesType);
  const topics = (output?.topics ?? []).map((t) => SDP_TOPIC_LABELS[t]).join(", ");
  if (!output?.durationMinutes) {
    return (
      <div className="text-xs text-muted sm:pt-7">
        Téma (SDP RgŠ27) se bere ze série: {topics}.
      </div>
    );
  }
  const minutes = Number(value);
  const check = value ? checkDuration(output, minutes) : null;
  return (
    <Field
      label="Délka dílu v minutách"
      error={error}
      hint={`Rozsah dle ZPP: ${formatDurationRange(output)}. Téma (SDP RgŠ27) se bere ze série: ${topics}.`}
    >
      <input
        name="durationMinutes"
        type="text"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        className={inputClass}
      />
      {check && check !== "ok" ? (
        <span className="mt-1 block text-sm text-amber-700">
          Délka je {check === "kratsi" ? "kratší" : "delší"} než rozsah dle ZPP – ŘO může díl
          neuznat, zvažte žádost o změnu parametru výstupu.
        </span>
      ) : null}
    </Field>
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
      {pending ? "Ukládám…" : isEdit ? "Uložit změny" : "Přidat výstup"}
    </button>
  );
}

function OverwriteButton({ duplicateId }: { duplicateId: string }) {
  const { pending } = useFormStatus();
  async function overwriteAction(formData: FormData) {
    await updateOutputItemAction(duplicateId, initial, formData);
  }
  return (
    <button
      type="submit"
      formAction={overwriteAction}
      disabled={pending}
      className="rounded-lg border border-red-600 px-6 py-3 font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"
    >
      Přepsat existující záznam
    </button>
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

const inputClass =
  "w-full rounded-lg border border-black/15 px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";
