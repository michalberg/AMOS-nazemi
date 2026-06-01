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

export async function createEvent(
  data: Omit<EventDoc, "id" | "participantCount" | "createdAt">
): Promise<string> {
  const ref = await adminDb.collection(COLLECTION).add({
    ...data,
    participantCount: 0,
    createdAt: Date.now(),
  });
  return ref.id;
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
