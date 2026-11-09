import "server-only";
import { listAllRegistrations } from "./registrations";
import { listOpjakEvents } from "./events";
import { nameKey } from "./utils";
import type { EventDoc, RegistrationDoc } from "./types";

export interface IndicatorPerson {
  key: string; // stabilní klíč osoby (pro React key i CSV), viz personKey()
  firstName: string;
  lastName: string;
  email: string;
  events: string[]; // názvy akcí, kterých se osoba účastnila
  count: number;
}

// Klíč pro párování téže osoby napříč akcemi: podle e-mailu, nebo (bez
// e-mailu, typicky prezenční listina z offline akce) podle jména a příjmení.
function personKey(r: RegistrationDoc): string {
  const email = r.email.trim().toLowerCase();
  if (email) return `email:${email}`;
  return `name:${nameKey(`${r.firstName} ${r.lastName}`)}`;
}

export interface TypeStat {
  eventType: string;
  eventsCount: number; // počet akcí tohoto typu v DB
  participations: number; // celkový počet účastí
  uniquePeople: number; // unikátní osoby dle e-mailu
}

export interface IndicatorsFilter {
  eventIds?: string[];
  eventTypes?: string[];
  duplicatesOnly?: boolean;
}

export interface IndicatorsData {
  people: IndicatorPerson[];
  totalRecords: number;
  uniqueCount: number;
  duplicatesCount: number; // unikátní účastníci na 2+ akcích (v aktuálním filtru)
  events: EventDoc[];
  typeStats: TypeStat[]; // vždy z celku, bez filtru – pro přehled cílů
}

export async function getIndicators(filter?: IndicatorsFilter): Promise<IndicatorsData> {
  // Jen akce OP JAK – účastníci akcí mimo projekt se do indikátorů nepočítají.
  const [regs, events] = await Promise.all([listAllRegistrations(), listOpjakEvents()]);
  const nameById = new Map(events.map((e) => [e.id, e.name]));
  const typeById = new Map(events.map((e) => [e.id, e.eventType]));

  const allActive = regs.filter((r) => r.status === "participant" && nameById.has(r.eventId));

  // typeStats vždy z celku – nezávislé na filtru
  const eventsByType = new Map<string, number>();
  for (const e of events) {
    eventsByType.set(e.eventType, (eventsByType.get(e.eventType) ?? 0) + 1);
  }
  const typeMap = new Map<string, { participations: number; people: Set<string> }>();
  for (const r of allActive) {
    const type = typeById.get(r.eventId) ?? "";
    if (!type) continue;
    const s = typeMap.get(type) ?? { participations: 0, people: new Set() };
    s.participations++;
    s.people.add(personKey(r));
    typeMap.set(type, s);
  }
  const typeStats: TypeStat[] = Array.from(typeMap.entries()).map(([type, s]) => ({
    eventType: type,
    eventsCount: eventsByType.get(type) ?? 0,
    participations: s.participations,
    uniquePeople: s.people.size,
  }));

  // Filtrace pro tabulku osob
  let filtered = allActive;
  if (filter?.eventTypes?.length) {
    filtered = filtered.filter((r) =>
      filter.eventTypes!.includes(typeById.get(r.eventId) ?? "")
    );
  }
  if (filter?.eventIds?.length) {
    filtered = filtered.filter((r) => filter.eventIds!.includes(r.eventId));
  }

  const byPerson = new Map<string, IndicatorPerson>();
  for (const r of filtered) {
    const key = personKey(r);
    const eventName = nameById.get(r.eventId) ?? "(neznámá akce)";
    const existing = byPerson.get(key);
    if (existing) {
      if (!existing.events.includes(eventName)) existing.events.push(eventName);
      existing.firstName = r.firstName;
      existing.lastName = r.lastName;
    } else {
      byPerson.set(key, {
        key,
        firstName: r.firstName,
        lastName: r.lastName,
        email: r.email,
        events: [eventName],
        count: 0,
      });
    }
  }

  let people = Array.from(byPerson.values())
    .map((p) => ({ ...p, count: p.events.length }))
    .sort((a, b) => a.lastName.localeCompare(b.lastName, "cs"));

  const duplicatesCount = people.filter((p) => p.count > 1).length;

  if (filter?.duplicatesOnly) {
    people = people.filter((p) => p.count > 1);
  }

  return {
    people,
    totalRecords: filtered.length,
    uniqueCount: byPerson.size,
    duplicatesCount,
    events,
    typeStats,
  };
}
