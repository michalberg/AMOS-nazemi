import { getIndicators } from "@/lib/indicators";
import { listOutputItems } from "@/lib/outputs";
import {
  OUTPUT_SERIES_LABELS,
  OUTPUT_SERIES_TARGETS,
  type EventType,
  type OutputSeriesType,
} from "@/lib/types";
import { progressColor } from "@/lib/utils";
import IndicatorsFilter from "./IndicatorsFilter";

export const dynamic = "force-dynamic";

export const metadata = { title: "Indikátory – Administrace" };

interface Target {
  label: string;
  events: number;
  perEvent: number;
}

const TARGETS: Partial<Record<EventType, Target>> = {
  "zive-nahravani-podcastu": { label: "Podcastová série naživo", events: 5, perEvent: 20 },
  "workshop-mapovani-akteru": { label: "Workshopy mapování aktérů", events: 6, perEvent: 12 },
  hackathon: { label: "Hackathony", events: 4, perEvent: 10 },
  "workshop-scenarioveho-planovani": {
    label: "Workshopy scénářového plánování",
    events: 5,
    perEvent: 12,
  },
  "world-cafe-workshop": { label: "World café sessions", events: 5, perEvent: 25 },
  "webinar-explaineru": { label: "Webináře k explainerům", events: 10, perEvent: 10 },
  "webinar-dekarbonizace": { label: "Webináře k dekarbonizaci", events: 12, perEvent: 10 },
  "kratkodoby-kurz": { label: "Kurz ochrany klimatu", events: 2, perEvent: 20 },
  "dlouhodoby-kurz": { label: "Akademie ochrany klimatu", events: 2, perEvent: 20 },
};

export default async function IndicatorsPage({
  searchParams,
}: {
  searchParams: { types?: string; events?: string; duplicates?: string };
}) {
  const activeTypes = searchParams.types?.split(",").filter(Boolean) ?? [];
  const activeEventIds = searchParams.events?.split(",").filter(Boolean) ?? [];
  const duplicatesOnly = searchParams.duplicates === "1";

  const [{ people, totalRecords, uniqueCount, duplicatesCount, events, typeStats }, outputItems] =
    await Promise.all([
      getIndicators({
        eventTypes: activeTypes.length ? activeTypes : undefined,
        eventIds: activeEventIds.length ? activeEventIds : undefined,
        duplicatesOnly,
      }),
      listOutputItems(),
    ]);

  const statByType = new Map(typeStats.map((s) => [s.eventType, s]));

  const outputCountByType = new Map<OutputSeriesType, number>();
  for (const item of outputItems) {
    outputCountByType.set(item.seriesType, (outputCountByType.get(item.seriesType) ?? 0) + 1);
  }

  const TOTAL_PARTICIPANTS_TARGET = 897; // součet všech typů + 200 Discord (mimo systém)
  const TOTAL_EVENTS_TARGET = Object.values(TARGETS).reduce((s, t) => s + t.events, 0);
  const globalParticipations = typeStats.reduce((s, t) => s + t.participations, 0);
  const globalEventsCount = events.length;
  const participationsPct = Math.min(
    100,
    Math.round((globalParticipations / TOTAL_PARTICIPANTS_TARGET) * 100)
  );
  const eventsPct = Math.min(
    100,
    Math.round((globalEventsCount / TOTAL_EVENTS_TARGET) * 100)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-dark">Indikátory</h1>
        <a
          href="/admin/indikatory/csv"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
        >
          Stáhnout CSV
        </a>
      </div>

      {/* Celkový postup projektu */}
      <div className="rounded-xl bg-white p-5 shadow-sm">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-dark">Účastníci celkem</span>
          <span className="text-sm text-muted">
            <strong className="text-dark">{globalParticipations}</strong> / {TOTAL_PARTICIPANTS_TARGET}{" "}
            <span className="text-xs">({participationsPct} %)</span>
          </span>
        </div>
        <div className="mt-2 h-4 w-full rounded-full bg-black/10">
          <div
            className={`h-4 rounded-full transition-all ${progressColor(participationsPct)}`}
            style={{ width: `${participationsPct}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-muted">
          Zahrnuje 200 účastníků Discord komunity, kteří nejsou evidováni v tomto systému.
        </p>

        <div className="mt-4 flex items-baseline justify-between">
          <span className="text-sm font-medium text-dark">Akce celkem</span>
          <span className="text-sm text-muted">
            <strong className="text-dark">{globalEventsCount}</strong> / {TOTAL_EVENTS_TARGET}{" "}
            <span className="text-xs">({eventsPct} %)</span>
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full rounded-full bg-black/10">
          <div
            className={`h-2 rounded-full transition-all ${progressColor(eventsPct)}`}
            style={{ width: `${eventsPct}%` }}
          />
        </div>
      </div>

      {/* Cíle OP JAK */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">
          Cíle OP JAK
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {(Object.entries(TARGETS) as [EventType, Target][]).map(([type, target]) => {
            const stat = statByType.get(type);
            const totalTarget = target.events * target.perEvent;
            const participations = stat?.participations ?? 0;
            const eventsCount = stat?.eventsCount ?? 0;
            const pct =
              totalTarget > 0 ? Math.min(100, Math.round((participations / totalTarget) * 100)) : 0;
            const barColor = progressColor(pct);
            return (
              <div key={type} className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-sm font-semibold text-dark">{target.label}</p>
                <p className="mt-0.5 text-xs text-muted">
                  cíl: {target.events} akcí × {target.perEvent} osob = {totalTarget}
                </p>
                <div className="mt-2 flex gap-4 text-xs">
                  <span>
                    Akcí:{" "}
                    <strong className={eventsCount >= target.events ? "text-green-600" : "text-dark"}>
                      {eventsCount}
                    </strong>
                    /{target.events}
                  </span>
                  <span>
                    Účastníků:{" "}
                    <strong className={participations >= totalTarget ? "text-green-600" : "text-dark"}>
                      {participations}
                    </strong>
                    /{totalTarget}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full rounded-full bg-black/10">
                  <div
                    className={`h-2 rounded-full transition-all ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-0.5 text-right text-xs text-muted">{pct} %</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Výstupy (obsahové série bez účastníků) */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">
          Výstupy
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(OUTPUT_SERIES_LABELS) as OutputSeriesType[]).map((type) => {
            const target = OUTPUT_SERIES_TARGETS[type];
            const count = outputCountByType.get(type) ?? 0;
            const pct = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;
            return (
              <div key={type} className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-sm font-semibold text-dark">{OUTPUT_SERIES_LABELS[type]}</p>
                <p className="mt-0.5 text-xs text-muted">cíl: {target} dílů</p>
                <div className="mt-2 text-xs">
                  Dílů:{" "}
                  <strong className={count >= target ? "text-green-600" : "text-dark"}>
                    {count}
                  </strong>
                  /{target}
                </div>
                <div className="mt-1.5 h-2 w-full rounded-full bg-black/10">
                  <div
                    className={`h-2 rounded-full transition-all ${progressColor(pct)}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-0.5 text-right text-xs text-muted">{pct} %</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filtr + přehled */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-accent">
            Přehled účastníků
          </h2>
        </div>

        <div className="mt-3">
          <IndicatorsFilter
            events={events}
            activeTypes={activeTypes}
            activeEventIds={activeEventIds}
            duplicatesOnly={duplicatesOnly}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-4">
          <div className="rounded-xl bg-white px-5 py-3 shadow-sm">
            <div className="text-2xl font-bold text-dark">{totalRecords}</div>
            <div className="text-xs text-muted">účastí celkem</div>
          </div>
          <div className="rounded-xl bg-white px-5 py-3 shadow-sm">
            <div className="text-2xl font-bold text-accent">{uniqueCount}</div>
            <div className="text-xs text-muted">unikátních účastníků</div>
          </div>
          <div className="rounded-xl bg-white px-5 py-3 shadow-sm">
            <div className="text-2xl font-bold text-dark">{duplicatesCount}</div>
            <div className="text-xs text-muted">účastníků na 2+ akcích</div>
          </div>
        </div>

        {people.length === 0 ? (
          <p className="mt-4 rounded-lg bg-white p-6 text-muted">
            {duplicatesOnly
              ? "Žádní opakovaní účastníci."
              : "Zatím žádné přihlášky."}
          </p>
        ) : (
          <div className="mt-4 overflow-hidden rounded-xl bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/10 text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Jméno</th>
                  <th className="px-4 py-3 font-medium">Příjmení</th>
                  <th className="px-4 py-3 font-medium">E-mail</th>
                  <th className="px-4 py-3 font-medium">Akce</th>
                  <th className="px-4 py-3 font-medium">Počet</th>
                </tr>
              </thead>
              <tbody>
                {people.map((p) => (
                  <tr
                    key={p.key}
                    className={`border-b border-black/5 align-top last:border-0 ${
                      p.count > 1 ? "bg-accent/5" : ""
                    }`}
                  >
                    <td className="px-4 py-2">{p.firstName}</td>
                    <td className="px-4 py-2">{p.lastName}</td>
                    <td className="px-4 py-2">{p.email || "—"}</td>
                    <td className="px-4 py-2">
                      <ul className="list-disc pl-4">
                        {p.events.map((e, i) => (
                          <li key={i}>{e}</li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={`font-bold ${p.count > 1 ? "text-accent" : "text-dark"}`}
                      >
                        {p.count}
                      </span>
                      {p.count > 1 ? (
                        <span className="ml-1.5 rounded bg-accent/10 px-1.5 py-0.5 text-xs text-accent">
                          opakovaný
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
