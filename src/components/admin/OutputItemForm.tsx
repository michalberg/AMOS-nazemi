"use client";

import { useState, useTransition } from "react";
import { useFormState, useFormStatus } from "react-dom";
import {
  fetchOutputMetadataAction,
  updateOutputItemAction,
  type OutputItemFormState,
} from "@/app/admin/(dashboard)/actions";
import {
  OUTPUT_SERIES_CODES,
  OUTPUT_SERIES_LABELS,
  type OutputItemDoc,
  type OutputSeriesType,
} from "@/lib/types";

type Action = (prev: OutputItemFormState, fd: FormData) => Promise<OutputItemFormState>;

const initial: OutputItemFormState = { ok: false };

const URL_HINTS: Record<OutputSeriesType, string> = {
  "graficky-explainer": "Web: https://faktaoklimatu.cz/explainery/…",
  "video-explainer": "YouTube: https://www.youtube.com/watch?v=…",
  podcast: "Podcast: https://2050podcast.cz/epizody/…",
};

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
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetching, startFetching] = useTransition();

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
        hint={`${URL_HINTS[seriesType]} Podle URL se zkusí načíst název, popis, autor a datum.`}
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
          onChange={(e) => setSeriesType(e.target.value as OutputSeriesType)}
          className={inputClass}
        >
          {(Object.keys(OUTPUT_SERIES_LABELS) as OutputSeriesType[]).map((t) => (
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

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton isEdit={isEdit} />
        {!isEdit && state.duplicate ? (
          <OverwriteButton duplicateId={state.duplicate.id} />
        ) : null}
      </div>
    </form>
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
