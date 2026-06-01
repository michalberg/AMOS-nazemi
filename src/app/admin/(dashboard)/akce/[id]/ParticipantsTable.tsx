"use client";

import { useState, useTransition } from "react";
import {
  changeStatusAction,
  updateRegistrationAction,
} from "../../actions";
import {
  AGE_CATEGORY_LABELS,
  type AgeCategory,
  type RegistrationDoc,
} from "@/lib/types";

export default function ParticipantsTable({
  eventId,
  participants,
  substitutes,
  capacity,
}: {
  eventId: string;
  participants: RegistrationDoc[];
  substitutes: RegistrationDoc[];
  capacity: number;
}) {
  return (
    <div className="space-y-6">
      <Group
        title={`Účastníci (${participants.length}/${capacity})`}
        rows={participants}
        eventId={eventId}
      />
      <Group
        title={`Náhradníci (${substitutes.length})`}
        rows={substitutes}
        eventId={eventId}
        isSubstituteGroup
      />
    </div>
  );
}

function Group({
  title,
  rows,
  eventId,
  isSubstituteGroup = false,
}: {
  title: string;
  rows: RegistrationDoc[];
  eventId: string;
  isSubstituteGroup?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
      <h2 className="border-b border-black/10 px-4 py-3 font-bold text-dark">{title}</h2>
      {rows.length === 0 ? (
        <p className="px-4 py-4 text-sm text-muted">Zatím nikdo.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-b border-black/10 text-muted">
            <tr>
              <th className="px-4 py-2 font-medium">Jméno</th>
              <th className="px-4 py-2 font-medium">E-mail</th>
              <th className="px-4 py-2 font-medium">Věk</th>
              <th className="px-4 py-2 font-medium">Newsletter</th>
              <th className="px-4 py-2 font-medium">Akce</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Row key={r.id} reg={r} eventId={eventId} isSubstituteGroup={isSubstituteGroup} />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Row({
  reg,
  eventId,
  isSubstituteGroup,
}: {
  reg: RegistrationDoc;
  eventId: string;
  isSubstituteGroup: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    firstName: reg.firstName,
    lastName: reg.lastName,
    email: reg.email,
    aboutYou: reg.aboutYou ?? "",
    ageCategory: reg.ageCategory,
  });

  function save() {
    startTransition(async () => {
      await updateRegistrationAction(reg.id, eventId, {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        aboutYou: form.aboutYou,
        ageCategory: form.ageCategory,
      });
      setEditing(false);
    });
  }

  function promote() {
    startTransition(async () => {
      await changeStatusAction(reg.id, "participant", eventId);
    });
  }

  function demote() {
    startTransition(async () => {
      await changeStatusAction(reg.id, "substitute", eventId);
    });
  }

  function cancel() {
    if (!window.confirm("Opravdu zrušit tuto přihlášku?")) return;
    startTransition(async () => {
      await changeStatusAction(reg.id, "cancelled", eventId);
    });
  }

  if (editing) {
    return (
      <tr className="border-b border-black/5 bg-surface/50 align-top last:border-0">
        <td className="px-4 py-2" colSpan={5}>
          <div className="grid gap-2 sm:grid-cols-2">
            <input className={editInput} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="Jméno" />
            <input className={editInput} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Příjmení" />
            <input className={editInput} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="E-mail" />
            <select className={editInput} value={form.ageCategory} onChange={(e) => setForm({ ...form, ageCategory: Number(e.target.value) as AgeCategory })}>
              {([1, 2, 3] as const).map((c) => (
                <option key={c} value={c}>{AGE_CATEGORY_LABELS[c]}</option>
              ))}
            </select>
            <input className={`${editInput} sm:col-span-2`} value={form.aboutYou} onChange={(e) => setForm({ ...form, aboutYou: e.target.value })} placeholder="Více o vás" />
          </div>
          <div className="mt-2 flex gap-2">
            <button onClick={save} disabled={pending} className="rounded bg-accent px-3 py-1 text-xs font-bold text-white disabled:opacity-60">Uložit</button>
            <button onClick={() => setEditing(false)} className="rounded border border-black/15 px-3 py-1 text-xs">Zrušit</button>
          </div>
        </td>
      </tr>
    );
  }

  const utmEntries = Object.entries(reg.utm ?? {}).filter(([, v]) => !!v) as [string, string][];
  const utmText = utmEntries.map(([k, v]) => `${UTM_LABELS[k] ?? k}: ${v}`).join(" · ");
  const hasDetail = !!reg.aboutYou || utmEntries.length > 0;

  return (
    <>
      <tr className={hasDetail ? "" : "border-b border-black/5 last:border-0"}>
        <td className="px-4 py-2 align-top">
          {reg.firstName} {reg.lastName}
        </td>
        <td className="px-4 py-2 align-top">{reg.email}</td>
        <td className="px-4 py-2 align-top">{AGE_CATEGORY_LABELS[reg.ageCategory]}</td>
        <td className="px-4 py-2 align-top">{reg.newsletterConsent ? "ano" : "—"}</td>
        <td className="px-4 py-2 align-top">
          <div className="flex flex-wrap gap-2 text-xs">
            <button onClick={() => setEditing(true)} className="text-accent hover:underline">Upravit</button>
            {isSubstituteGroup ? (
              <button onClick={promote} disabled={pending} className="text-green-700 hover:underline disabled:opacity-60">→ účastník</button>
            ) : (
              <button onClick={demote} disabled={pending} className="text-muted hover:underline disabled:opacity-60">→ náhradník</button>
            )}
            <button onClick={cancel} disabled={pending} className="text-red-600 hover:underline disabled:opacity-60">Zrušit</button>
          </div>
        </td>
      </tr>
      {hasDetail ? (
        <tr className="border-b border-black/5 last:border-0">
          <td colSpan={5} className="px-4 pb-3 pt-0">
            {reg.aboutYou ? (
              <p className="text-sm text-ink">
                <span className="font-medium text-muted">Více o sobě:</span> {reg.aboutYou}
              </p>
            ) : null}
            {utmText ? (
              <p className="mt-1 text-xs text-muted">
                <span className="font-medium">UTM:</span> {utmText}
              </p>
            ) : null}
          </td>
        </tr>
      ) : null}
    </>
  );
}

const UTM_LABELS: Record<string, string> = {
  source: "zdroj",
  medium: "médium",
  campaign: "kampaň",
  term: "klíčové slovo",
  content: "obsah",
};

const editInput = "rounded border border-black/15 px-2 py-1 text-sm";
