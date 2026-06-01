import "server-only";
import { listAllRegistrations } from "./registrations";
import { listEvents } from "./events";

export interface IndicatorPerson {
  firstName: string;
  lastName: string;
  email: string;
  events: string[]; // názvy akcí, kterých se osoba účastnila
  count: number; // počet různých akcí
}

export interface IndicatorsData {
  people: IndicatorPerson[];
  totalRecords: number; // počet účastí (účastníků) napříč akcemi
  uniqueCount: number; // počet unikátních účastníků dle e-mailu
}

/**
 * Agreguje účastníky napříč všemi akcemi do přehledu osob (unikátnost dle e-mailu).
 * Počítají se jen reální účastníci (status "participant"), ne náhradníci ani zrušení.
 */
export async function getIndicators(): Promise<IndicatorsData> {
  const [regs, events] = await Promise.all([listAllRegistrations(), listEvents()]);
  const nameById = new Map(events.map((e) => [e.id, e.name]));

  // Do indikátorů počítáme jen reálné účastníky (ne náhradníky, ne zrušené)
  const active = regs.filter((r) => r.status === "participant");

  const byEmail = new Map<string, IndicatorPerson>();
  for (const r of active) {
    const key = r.email.trim().toLowerCase();
    const eventName = nameById.get(r.eventId) ?? "(neznámá akce)";
    const existing = byEmail.get(key);
    if (existing) {
      if (!existing.events.includes(eventName)) existing.events.push(eventName);
      // ponecháme nejnovější podobu jména (přihlášky jsou seřazené vzestupně)
      existing.firstName = r.firstName;
      existing.lastName = r.lastName;
    } else {
      byEmail.set(key, {
        firstName: r.firstName,
        lastName: r.lastName,
        email: r.email,
        events: [eventName],
        count: 0,
      });
    }
  }

  const people = Array.from(byEmail.values())
    .map((p) => ({ ...p, count: p.events.length }))
    .sort((a, b) => a.lastName.localeCompare(b.lastName, "cs"));

  return { people, totalRecords: active.length, uniqueCount: byEmail.size };
}
