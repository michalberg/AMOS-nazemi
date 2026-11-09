import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebaseAdmin";
import type { EventDoc } from "./types";

const COLLECTION = "events";

function mapEvent(id: string, data: FirebaseFirestore.DocumentData): EventDoc {
  return { id, ...(data as Omit<EventDoc, "id">) };
}

export async function listEvents(): Promise<EventDoc[]> {
  const snap = await adminDb.collection(COLLECTION).orderBy("date", "desc").get();
  return snap.docs.map((d) => mapEvent(d.id, d.data()));
}

// Akce vykazované v rámci OP JAK (indikátory, SDP). Chybějící příznak
// isOpjak = ano (starší akce před zavedením příznaku), stejně jako ve formuláři.
export async function listOpjakEvents(): Promise<EventDoc[]> {
  const events = await listEvents();
  return events.filter((e) => e.isOpjak !== false);
}

export async function getEventById(id: string): Promise<EventDoc | null> {
  const doc = await adminDb.collection(COLLECTION).doc(id).get();
  return doc.exists ? mapEvent(doc.id, doc.data()!) : null;
}

export async function getEventBySlug(slug: string): Promise<EventDoc | null> {
  const snap = await adminDb
    .collection(COLLECTION)
    .where("slug", "==", slug)
    .limit(1)
    .get();
  if (snap.empty) return null;
  const d = snap.docs[0];
  return mapEvent(d.id, d.data());
}

export async function slugExists(slug: string, exceptId?: string): Promise<boolean> {
  const snap = await adminDb
    .collection(COLLECTION)
    .where("slug", "==", slug)
    .limit(1)
    .get();
  if (snap.empty) return false;
  return snap.docs[0].id !== exceptId;
}

export async function getEventByNumber(num: number): Promise<EventDoc | null> {
  const snap = await adminDb
    .collection(COLLECTION)
    .where("eventNumber", "==", num)
    .limit(1)
    .get();
  if (snap.empty) return null;
  const d = snap.docs[0];
  return mapEvent(d.id, d.data());
}

export async function createEvent(
  data: Omit<EventDoc, "id" | "eventNumber" | "participantCount" | "createdAt">
): Promise<string> {
  // Pořadové číslo akce přidělíme atomicky z čítače (counters/events.lastNumber),
  // aby krátká URL akce.faktaoklimatu.cz/{n} byla co nejkratší.
  const counterRef = adminDb.collection("counters").doc("events");
  const eventRef = adminDb.collection(COLLECTION).doc();
  await adminDb.runTransaction(async (tx) => {
    const counterSnap = await tx.get(counterRef);
    const last = counterSnap.exists ? (counterSnap.get("lastNumber") as number) : 0;
    const next = (typeof last === "number" ? last : 0) + 1;
    tx.set(eventRef, {
      ...data,
      eventNumber: next,
      participantCount: 0,
      createdAt: Date.now(),
    });
    tx.set(counterRef, { lastNumber: next }, { merge: true });
  });
  return eventRef.id;
}

export async function updateEvent(
  id: string,
  data: Partial<Omit<EventDoc, "id" | "createdAt">>
): Promise<void> {
  // Prázdná (undefined) volitelná pole se mají při editaci smazat,
  // ne ignorovat – proto je nahradíme FieldValue.delete().
  const payload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    payload[key] = value === undefined ? FieldValue.delete() : value;
  }
  await adminDb.collection(COLLECTION).doc(id).update(payload);
}

export async function deleteEvent(id: string): Promise<void> {
  await adminDb.collection(COLLECTION).doc(id).delete();
}
