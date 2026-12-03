import "server-only";
import { adminDb } from "./firebaseAdmin";
import { defaultConfirmationEmail, defaultSubstituteEmail } from "./constants";
import { createEvent } from "./events";
import { createFeedback } from "./feedback";
import { createOutputItem } from "./outputs";
import { createRegistration } from "./registrations";
import type { AgeCategory, EventType, OutputSeriesType } from "./types";
import { hasMultipleSeriesRuns, OUTPUTS } from "./zpp";
import { REACH_SOURCES, ZOR_SCHEDULE } from "@/config/projekt";

// Testovací (ukázková) data pro vyzkoušení administrace: akce ke každému
// výstupu typu akce s účastníky a díly ke každému obsahovému výstupu,
// včetně několika typických chyb pro stránku Kontrola ZoR. Data se generují
// z konfigurace výstupů (config/projekt.ts), takže fungují pro každou
// organizaci. Všechny záznamy nesou příznak `demo: true` (registrace
// utm.source "demo") a mazání odstraní jen je.
//
// Funkce je dostupná jen proti emulátoru (lokální vývoj) nebo s proměnnou
// DEMO_DATA_ENABLED=true (testovací instance na webu). V ostré instanci musí
// být vypnutá, jinak by se data propsala do indikátorů a příloh ZoR.

export function demoDataEnabled(): boolean {
  return Boolean(process.env.FIRESTORE_EMULATOR_HOST) || process.env.DEMO_DATA_ENABLED === "true";
}

const DEMO_SOURCE = "demo";

// Vymyšlené osoby; část se opakuje na více akcích (unikátní osoby v 525 105),
// dvě jsou bez e-mailu (offline prezenční listina).
const PEOPLE: { firstName: string; lastName: string; email: string; age: AgeCategory }[] = [
  { firstName: "Jana", lastName: "Ukázková", email: "jana.ukazkova@example.org", age: 2 },
  { firstName: "Petr", lastName: "Zkušební", email: "petr.zkusebni@example.org", age: 2 },
  { firstName: "Klára", lastName: "Testová", email: "klara.testova@example.org", age: 1 },
  { firstName: "Tomáš", lastName: "Vzorový", email: "tomas.vzorovy@example.org", age: 1 },
  { firstName: "Marie", lastName: "Příkladná", email: "marie.prikladna@example.org", age: 3 },
  { firstName: "Ondřej", lastName: "Pokusný", email: "ondrej.pokusny@example.org", age: 2 },
  { firstName: "Eva", lastName: "Modelová", email: "eva.modelova@example.org", age: 1 },
  { firstName: "Jiří", lastName: "Cvičný", email: "", age: 3 },
  { firstName: "Lucie", lastName: "Fiktivní", email: "lucie.fiktivni@example.org", age: 2 },
  { firstName: "Karel", lastName: "Smyšlený", email: "", age: 2 },
];

function isoDaysFrom(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export async function seedDemoData(): Promise<{ events: number; registrations: number; items: number }> {
  const today = new Date();
  const projectStart = ZOR_SCHEDULE.projectStart;
  // Proběhlé akce rozložené do posledních týdnů, ale ne před začátek projektu.
  const pastDate = (daysAgo: number) => {
    const d = isoDaysFrom(today, -daysAgo);
    return d < projectStart ? projectStart : d;
  };

  let events = 0;
  let registrations = 0;
  let items = 0;
  let personCursor = 0;
  let shortDone = false;
  let mismatchDone = false;
  let futureDone = false;
  let feedbackDone = false;

  const akce = OUTPUTS.filter((o) => o.kind === "akce");
  for (let i = 0; i < akce.length; i++) {
    const o = akce[i];
    const count = o.multiDay ? 1 : 2;
    for (let n = 1; n <= count; n++) {
      // První akce prvního výstupu je budoucí (otevřená přihláška na webu).
      const future = !futureDone;
      futureDone = true;
      let date: string;
      let endDate: string | undefined;
      // Vícedenní program: krátký (do 3 dnů, např. fórum) proběhne v souvislých
      // dnech, delší (série víkendů) se rozloží do několika týdnů.
      const days = o.multiDay ? Number(/(\d+)\s*dn/.exec(o.scope)?.[1] ?? 2) : 1;
      const contiguous = days <= 3;
      if (future) {
        date = isoDaysFrom(today, 14);
        endDate = o.multiDay ? isoDaysFrom(today, 14 + (contiguous ? days - 1 : 42)) : undefined;
      } else if (o.multiDay && contiguous) {
        date = pastDate(12 + i * 3);
        endDate = isoDaysFrom(new Date(date), days - 1);
      } else if (o.multiDay) {
        date = pastDate(60 + i * 3);
        endDate = pastDate(5 + i);
      } else {
        date = pastDate(10 + i * 7 + n * 3);
      }
      const startTime = "10:00";
      let minutes = o.durationMinutes?.min ?? 120;
      // Jedna proběhlá akce schválně kratší, než stanoví ZPP (chyba v Kontrole ZoR).
      if (!future && !shortDone && o.durationMinutes) {
        minutes = Math.max(30, o.durationMinutes.min - 30);
        shortDone = true;
      }
      const label = o.shortLabel || o.label;
      const name = `Ukázka: ${label}${count > 1 ? ` ${n}` : ""}`;
      const isOnline = o.form === "online";
      const eventId = await createEvent({
        name,
        slug: `ukazka-${o.id}-${n}`,
        eventType: o.id as EventType,
        date,
        endDate,
        startTime,
        endTime: addMinutes(startTime, minutes),
        location: isOnline ? "Online" : "Ukázkové místo, Brno",
        isOnline,
        isOpjak: true,
        descriptionHtml: `Testovací akce pro vyzkoušení systému (${o.code} ${o.label}). Po vyzkoušení ji smažte tlačítkem „Smazat testovací data“.`,
        seriesRun: hasMultipleSeriesRuns(o) ? 1 : undefined,
        ageTargetGroup: o.defaultAgeTargetGroup,
        capacity: 30,
        confirmationEmailText: defaultConfirmationEmail(isOnline),
        substituteEmailText: defaultSubstituteEmail(),
      });
      await adminDb.collection("events").doc(eventId).update({ demo: true });
      events++;
      if (future) continue;

      // 2–4 účastníci z kruhového seznamu, takže se osoby na akcích opakují.
      const size = 2 + ((i + n) % 3);
      for (let k = 0; k < size; k++) {
        const p = PEOPLE[(personCursor + k) % PEOPLE.length];
        await createRegistration({
          eventId,
          firstName: p.firstName,
          lastName: p.lastName,
          email: p.email,
          ageCategory: p.age,
          newsletterConsent: false,
          utm: { source: DEMO_SOURCE },
        });
        registrations++;
      }
      personCursor += size - 1;

      // Počet podpisů na prezenční listině; jednou schválně nesouhlasí.
      const signed = !mismatchDone && !isOnline ? size + 1 : size;
      if (!isOnline) mismatchDone = true;
      await adminDb.collection("events").doc(eventId).update({ signedCount: signed });

      if (!feedbackDone) {
        feedbackDone = true;
        for (const [q, comment] of [[5, "Skvělá akce, díky!"], [4, ""], [5, "Více času na diskuzi."]] as const) {
          await createFeedback({ eventId, q1: q, q2: q, q3: 4, q4: q, q5: comment, newsletterConsent: false });
        }
      }
    }
  }

  const obsah = OUTPUTS.filter((o) => o.kind === "obsah");
  for (let i = 0; i < obsah.length; i++) {
    const o = obsah[i];
    const count = Math.min(o.unitsPerRun > 1 ? 3 : 2, o.runs * o.unitsPerRun);
    for (let n = 1; n <= count; n++) {
      const platforms: readonly string[] = o.reachPlatforms?.length ? o.reachPlatforms : [REACH_SOURCES[0] ?? "Web"];
      // Poslední díl prvního výstupu bez dosahu (upozornění v Kontrole ZoR).
      const noReach = i === 0 && n === count;
      const id = await createOutputItem({
        seriesType: o.id as OutputSeriesType,
        title: `Ukázka: ${o.shortLabel || o.label} ${n}`,
        description: "Testovací díl pro vyzkoušení systému.",
        url: `https://example.org/ukazka/${o.id}-${n}`,
        author: "Ukázkový autor",
        date: pastDate(8 + i * 5 + n * 4),
        ageTargetGroup: o.defaultAgeTargetGroup,
        reach: noReach ? [] : platforms.map((platform, k) => ({ platform, count: 300 * (n + k + 1) })),
        durationMinutes: o.durationMinutes ? o.durationMinutes.min : undefined,
      });
      await adminDb.collection("outputItems").doc(id).update({ demo: true });
      items++;
    }
  }

  return { events, registrations, items };
}

export async function clearDemoData(): Promise<{ events: number; items: number }> {
  const eventsSnap = await adminDb.collection("events").where("demo", "==", true).get();
  let batch = adminDb.batch();
  let ops = 0;
  const flush = async () => {
    if (ops > 0) await batch.commit();
    batch = adminDb.batch();
    ops = 0;
  };
  const del = async (ref: FirebaseFirestore.DocumentReference) => {
    batch.delete(ref);
    if (++ops >= 400) await flush();
  };

  for (const ev of eventsSnap.docs) {
    for (const coll of ["registrations", "feedback"]) {
      const snap = await adminDb.collection(coll).where("eventId", "==", ev.id).get();
      for (const d of snap.docs) await del(d.ref);
    }
    await del(ev.ref);
  }
  const itemsSnap = await adminDb.collection("outputItems").where("demo", "==", true).get();
  for (const d of itemsSnap.docs) await del(d.ref);
  await flush();
  return { events: eventsSnap.size, items: itemsSnap.size };
}

export async function demoDataCount(): Promise<number> {
  const [e, i] = await Promise.all([
    adminDb.collection("events").where("demo", "==", true).count().get(),
    adminDb.collection("outputItems").where("demo", "==", true).count().get(),
  ]);
  return e.data().count + i.data().count;
}
