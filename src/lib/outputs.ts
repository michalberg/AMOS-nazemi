import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebaseAdmin";
import type { OutputItemDoc } from "./types";

const COLLECTION = "outputItems";

function mapOutputItem(id: string, data: FirebaseFirestore.DocumentData): OutputItemDoc {
  return { id, ...(data as Omit<OutputItemDoc, "id">) };
}

export async function listOutputItems(): Promise<OutputItemDoc[]> {
  const snap = await adminDb.collection(COLLECTION).orderBy("date", "asc").get();
  return snap.docs.map((d) => mapOutputItem(d.id, d.data()));
}

export async function getOutputItemById(id: string): Promise<OutputItemDoc | null> {
  const doc = await adminDb.collection(COLLECTION).doc(id).get();
  return doc.exists ? mapOutputItem(doc.id, doc.data()!) : null;
}

export async function getOutputItemByUrl(url: string): Promise<OutputItemDoc | null> {
  const snap = await adminDb.collection(COLLECTION).where("url", "==", url).limit(1).get();
  return snap.empty ? null : mapOutputItem(snap.docs[0].id, snap.docs[0].data());
}

export async function createOutputItem(
  data: Omit<OutputItemDoc, "id" | "createdAt">
): Promise<string> {
  const ref = adminDb.collection(COLLECTION).doc();
  await ref.set({ ...data, createdAt: Date.now() });
  return ref.id;
}

export async function updateOutputItem(
  id: string,
  data: Partial<Omit<OutputItemDoc, "id" | "createdAt">>
): Promise<void> {
  const payload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    payload[key] = value === undefined ? FieldValue.delete() : value;
  }
  await adminDb.collection(COLLECTION).doc(id).update(payload);
}

export async function deleteOutputItem(id: string): Promise<void> {
  await adminDb.collection(COLLECTION).doc(id).delete();
}
