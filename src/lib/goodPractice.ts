import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebaseAdmin";
import type { GoodPracticeDoc } from "./types";

// Evidence příkladů dobré praxe – kolekce goodPractices, doc id = outputId.
const COLLECTION = "goodPractices";

export async function listGoodPractices(): Promise<GoodPracticeDoc[]> {
  const snap = await adminDb.collection(COLLECTION).get();
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GoodPracticeDoc, "id">) }));
}

export async function getGoodPractice(outputId: string): Promise<GoodPracticeDoc | null> {
  const doc = await adminDb.collection(COLLECTION).doc(outputId).get();
  return doc.exists ? { id: doc.id, ...(doc.data() as Omit<GoodPracticeDoc, "id">) } : null;
}

export async function saveGoodPractice(
  outputId: string,
  data: Omit<GoodPracticeDoc, "id" | "outputId" | "updatedAt">
): Promise<void> {
  // Prázdná volitelná pole se při uložení mažou.
  const payload: Record<string, unknown> = { outputId, updatedAt: Date.now() };
  for (const [key, value] of Object.entries(data)) {
    payload[key] = value === undefined ? FieldValue.delete() : value;
  }
  await adminDb.collection(COLLECTION).doc(outputId).set(payload, { merge: true });
}
