import "server-only";
import { adminDb } from "./firebaseAdmin";
import type { FeedbackDoc } from "./types";

const COLLECTION = "feedback";

function mapFeedback(id: string, data: FirebaseFirestore.DocumentData): FeedbackDoc {
  return { id, ...(data as Omit<FeedbackDoc, "id">) };
}

export interface NewFeedbackInput {
  eventId: string;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  q5?: string;
  q6?: string;
  email?: string;
  newsletterConsent: boolean;
}

export async function createFeedback(input: NewFeedbackInput): Promise<string> {
  const ref = await adminDb.collection(COLLECTION).add({
    ...input,
    q5: input.q5 ?? "",
    q6: input.q6 ?? "",
    email: input.email ?? "",
    createdAt: Date.now(),
  });
  return ref.id;
}

export async function listFeedbackByEvent(eventId: string): Promise<FeedbackDoc[]> {
  const snap = await adminDb.collection(COLLECTION).where("eventId", "==", eventId).get();
  return snap.docs
    .map((d) => mapFeedback(d.id, d.data()))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export interface ScaleSummary {
  key: string;
  count: number;
  average: number; // 0 pokud žádná data
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

/** Spočítá průměr a rozložení odpovědí pro škálové otázky q1–q4. */
export function summarizeFeedback(items: FeedbackDoc[]): ScaleSummary[] {
  const keys = ["q1", "q2", "q3", "q4"] as const;
  return keys.map((key) => {
    const dist: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    let count = 0;
    for (const it of items) {
      const v = it[key];
      if (v >= 1 && v <= 5) {
        dist[v as 1 | 2 | 3 | 4 | 5]++;
        sum += v;
        count++;
      }
    }
    return { key, count, average: count ? sum / count : 0, distribution: dist };
  });
}
