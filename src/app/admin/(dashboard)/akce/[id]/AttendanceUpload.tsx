"use client";

import { useRef, useState, useTransition } from "react";
import {
  applyAttendanceAction,
  previewAttendanceAction,
  type AttendanceDecision,
  type AttendancePreview,
} from "../../actions";
import { STATUS_LABELS } from "@/lib/types";

const EMPTY: AttendancePreview = { ok: false, threshold: 30 };

export default function AttendanceUpload({
  eventId,
  processedCount,
}: {
  eventId: string;
  processedCount: number;
}) {
  const alreadyProcessed = processedCount > 0;
  const formRef = useRef<HTMLFormElement>(null);
  const [result, setResult] = useState<AttendancePreview | null>(null);
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<"preview" | "apply" | null>(null);
  // Zamítnuté shody podle jména (regId) + potvrzení, že je admin zkontroloval.
  const [rejected, setRejected] = useState<Set<string>>(new Set());
  const [acknowledged, setAcknowledged] = useState(false);
  // E-maily nespárovaných z reportu, které admin vybral k přidání.
  const [addUnmatched, setAddUnmatched] = useState<Set<string>>(new Set());

  function runPreview() {
    if (!formRef.current) return;
    const fd = new FormData(formRef.current);
    setMode("preview");
    setRejected(new Set());
    setAcknowledged(false);
    setAddUnmatched(new Set());
    startTransition(async () => {
      const r = await previewAttendanceAction(eventId, EMPTY, fd);
      setResult(r);
      if (r.ok && r.unmatched) {
        setAddUnmatched(new Set(r.unmatched.filter((u) => u.minutes >= r.threshold).map((u) => u.email)));
      }
    });
  }

  // Náhled počítá „vše potvrzeno"; lokálně promítneme zamítnuté jmenné shody.
  function effective(d: AttendanceDecision): AttendanceDecision {
    if (d.matchType === "name" && rejected.has(d.regId)) {
      return {
        ...d,
        matched: false,
        minutes: 0,
        willBe: "no-show",
        changed: d.previousStatus !== "no-show",
      };
    }
    return d;
  }

  const decisions = (result?.decisions ?? []).map(effective);
  const nameMatches = (result?.decisions ?? []).filter((d) => d.matchType === "name");
  const willAttend = decisions.filter((d) => d.willBe === "participant").length;
  const willNoShow = decisions.filter((d) => d.willBe === "no-show").length;
  const changedCount = decisions.filter((d) => d.changed).length;
  const needsAck = nameMatches.length > 0;

  function toggleReject(regId: string) {
    setRejected((prev) => {
      const next = new Set(prev);
      if (next.has(regId)) next.delete(regId);
      else next.add(regId);
      return next;
    });
  }

  function runApply() {
    if (!formRef.current || !result?.ok) return;
    if (needsAck && !acknowledged) return;
    const overwriteNote = alreadyProcessed
      ? `POZOR: tato akce už má zpracovanou docházku (${processedCount} záznamů) – tímto ji přepíšete.\n\n`
      : "";
    const nameNote = needsAck
      ? `Z toho ${nameMatches.length - rejected.size} spárováno podle jména (potvrzeno).\n\n`
      : "";
    if (
      !window.confirm(
        `${overwriteNote}${nameNote}Zapsat docházku? ${willAttend} účastníků a ${willNoShow} neúčastníků ` +
          `(z toho ${changedCount} změn statusu). Akci lze ručně přepsat v tabulce výše.`
      )
    )
      return;
    const fd = new FormData(formRef.current);
    fd.set("rejectedNameMatches", JSON.stringify(Array.from(rejected)));
    fd.set("addUnmatchedEmails", JSON.stringify(Array.from(addUnmatched)));
    setMode("apply");
    startTransition(async () => {
      setResult(await applyAttendanceAction(eventId, EMPTY, fd));
    });
  }

  const showPreview = result?.ok && !result.applied;
  const showDone = result?.ok && result.applied;

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <h2 className="font-bold text-dark">Zpracovat docházku z reportu (Zoom)</h2>
      <p className="mt-1 text-sm text-muted">
        Nahrajte <strong>Attendee Report (CSV)</strong> z Zoomu. Systém deduplikuje
        připojení (sečte vícenásobná, sloučí překryvy ze dvou zařízení), porovná podle
        e-mailu s registrovanými a navrhne: kdo splnil práh → <strong>účastník</strong>{" "}
        (počítá se do indikátorů), ostatní → <strong>neúčastník</strong>.
      </p>

      {alreadyProcessed ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>Tato akce už má zpracovanou docházku</strong> ({processedCount}{" "}
          {processedCount === 1 ? "záznam" : processedCount < 5 ? "záznamy" : "záznamů"} s
          vyplněnou účastí). Další nahrání reportu ji celou přepíše podle nově zadaných
          parametrů – ruční úpravy statusů se ztratí.
        </p>
      ) : null}

      <form ref={formRef} className="mt-4 space-y-3">
        <div className="flex flex-wrap items-end gap-4">
          <label className="text-sm">
            <span className="mb-1 block font-medium text-dark">Report (CSV)</span>
            <input
              type="file"
              name="report"
              accept=".csv,text/csv"
              className="block text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-accent/90"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-dark">Min. účast (minut)</span>
            <input
              type="number"
              name="threshold"
              defaultValue={30}
              min={0}
              className="w-28 rounded-lg border border-black/15 px-3 py-1.5 text-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-dark">
              Počítat až od{" "}
              <span className="font-normal text-muted">(nepovinné, HH:MM)</span>
            </span>
            <input
              type="text"
              name="countFrom"
              placeholder="15:00"
              className="w-28 rounded-lg border border-black/15 px-3 py-1.5 text-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </label>
          <button
            type="button"
            onClick={runPreview}
            disabled={pending}
            className="rounded-lg border border-accent px-5 py-2 text-sm font-medium text-accent hover:bg-accent/5 disabled:opacity-60"
          >
            {pending && mode === "preview" ? "Načítám…" : "Načíst náhled"}
          </button>
        </div>
        <p className="text-xs text-muted">
          „Počítat až od“ oříznete minuty před daným časem – užitečné, když byla před
          akcí technická příprava a reální účastníci byli vpuštěni později.
        </p>
      </form>

      {result && !result.ok ? (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{result.error}</p>
      ) : null}

      {showDone ? (
        <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Hotovo – zapsáno {result!.updated} záznamů: {result!.willAttend} účastníků,{" "}
          {result!.willNoShow} neúčastníků.
          {result!.addedFromReport
            ? ` Přidáno ${result!.addedFromReport} nových registrací z reportu.`
            : null}{" "}
          Tabulka účastníků je nahoře aktualizovaná.
        </p>
      ) : null}

      {showPreview ? (
        <div className="mt-4 space-y-4">
          {result!.topic ? (
            <p className="text-sm text-muted">
              Report: <span className="font-medium text-dark">{result!.topic}</span>
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3 text-sm">
            <Stat label="V reportu" value={result!.totalInReport!} />
            <Stat label={`Účastník (≥ ${result!.threshold} min)`} value={willAttend} accent />
            <Stat label="Neúčastník" value={willNoShow} />
            <Stat label="Změn statusu" value={changedCount} />
          </div>

          {needsAck ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
              <p className="font-medium text-amber-900">
                ⚠ Spárováno podle jména ({nameMatches.length}) – zkontrolujte a potvrďte
              </p>
              <p className="mt-0.5 text-amber-900">
                Tito lidé se do Zoomu připojili pod jiným e-mailem, než pod kterým se
                registrovali. Spárovali jsme je podle shody jména. Odškrtněte ty, kteří
                spárováni být nemají (stanou se z nich neúčastníci).
              </p>
              <ul className="mt-2 space-y-1">
                {nameMatches.map((d) => {
                  const included = !rejected.has(d.regId);
                  return (
                    <li key={d.regId} className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={included}
                        onChange={() => toggleReject(d.regId)}
                      />
                      <span className={included ? "text-dark" : "text-muted line-through"}>
                        <strong>
                          {d.firstName} {d.lastName}
                        </strong>{" "}
                        <span className="text-muted">({d.email})</span> ↔ v reportu{" "}
                        <strong>{d.zoomName}</strong>{" "}
                        <span className="text-muted">({d.zoomEmail})</span> · {d.minutes} min
                      </span>
                    </li>
                  );
                })}
              </ul>
              <label className="mt-3 flex items-center gap-2 font-medium text-amber-900">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                />
                Zkontroloval/a jsem párování podle jména
              </label>
            </div>
          ) : null}

          <DecisionTable
            title={`Budou účastníci (${willAttend})`}
            rows={decisions.filter((d) => d.willBe === "participant")}
          />
          <DecisionTable
            title={`Budou neúčastníci (${willNoShow})`}
            rows={decisions.filter((d) => d.willBe === "no-show")}
          />

          {result!.unmatched!.length ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
              <p className="font-medium text-amber-900">
                V reportu, ale nejsou mezi registrovanými ({result!.unmatched!.length})
              </p>
              <p className="mt-0.5 text-amber-900">
                Vyberte, koho přidat jako novou registraci. Ti s {result!.threshold}+ minutami jsou
                předvybrání.
              </p>
              <ul className="mt-2 space-y-1">
                {result!.unmatched!.map((u) => {
                  const included = addUnmatched.has(u.email);
                  return (
                    <li key={u.email} className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={included}
                        onChange={() =>
                          setAddUnmatched((prev) => {
                            const next = new Set(prev);
                            if (next.has(u.email)) next.delete(u.email);
                            else next.add(u.email);
                            return next;
                          })
                        }
                      />
                      <span className={included ? "text-dark" : "text-muted"}>
                        <strong>{u.name}</strong>{" "}
                        <span className="text-muted">({u.email})</span> · {u.minutes} min
                        {u.minutes >= result!.threshold ? (
                          <span className="ml-1 rounded bg-green-100 px-1 text-xs text-green-800">
                            účastník
                          </span>
                        ) : (
                          <span className="ml-1 rounded bg-gray-100 px-1 text-xs text-gray-600">
                            neúčastník
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {addUnmatched.size > 0 ? (
                <p className="mt-2 text-xs text-amber-800">
                  Vybrané osoby budou přidány jako nové registrace (věková kategorie 30–64 let,
                  zdroj: zoom-import).
                </p>
              ) : null}
            </div>
          ) : null}

          {needsAck && !acknowledged ? (
            <p className="text-sm text-amber-700">
              Nejprve potvrďte zkontrolování párování podle jména.
            </p>
          ) : null}
          <button
            type="button"
            onClick={runApply}
            disabled={pending || (needsAck && !acknowledged)}
            className="rounded-lg bg-accent px-5 py-2 font-bold text-white hover:bg-accent/90 disabled:opacity-60"
          >
            {pending && mode === "apply" ? "Zapisuji…" : "Potvrdit a zapsat docházku"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="rounded-lg bg-surface px-4 py-2 text-center">
      <div className={`text-xl font-bold ${accent ? "text-accent" : "text-dark"}`}>{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}

function DecisionTable({
  title,
  rows,
}: {
  title: string;
  rows: AttendanceDecision[];
}) {
  if (rows.length === 0) return null;
  return (
    <div className="overflow-hidden rounded-lg border border-black/10">
      <h3 className="border-b border-black/10 bg-surface/60 px-3 py-2 text-sm font-bold text-dark">
        {title}
      </h3>
      <table className="w-full text-left text-sm">
        <thead className="border-b border-black/10 text-muted">
          <tr>
            <th className="px-3 py-1.5 font-medium">Jméno</th>
            <th className="px-3 py-1.5 font-medium">E-mail</th>
            <th className="px-3 py-1.5 font-medium">Účast</th>
            <th className="px-3 py-1.5 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.regId} className="border-b border-black/5 last:border-0">
              <td className="px-3 py-1.5">
                {d.firstName} {d.lastName}
                {d.matchType === "name" ? (
                  <span className="ml-1 rounded bg-amber-100 px-1 text-xs text-amber-800">
                    dle jména
                  </span>
                ) : null}
              </td>
              <td className="px-3 py-1.5">{d.email}</td>
              <td className="px-3 py-1.5">
                {d.matched ? `${d.minutes} min` : <span className="text-muted">nepřipojen</span>}
              </td>
              <td className="px-3 py-1.5">
                {d.changed ? (
                  <span className="text-dark">
                    <span className="text-muted">{STATUS_LABELS[d.previousStatus]}</span> →{" "}
                    <span className="font-medium">{STATUS_LABELS[d.willBe]}</span>
                  </span>
                ) : (
                  <span className="text-muted">beze změny</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
