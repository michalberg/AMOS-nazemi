import "server-only";
import { adminDb } from "./firebaseAdmin";
import { seriesRunKey } from "./zpp";
import type { CommunitySnapshotDoc, SeriesRunDoc } from "./types";

// Evidence plnění výstupů mimo samotné akce/díly: ručně uzavřené série
// (kolekce seriesRuns) a stavy počtu členů komunity (communitySnapshots).

const SERIES_RUNS = "seriesRuns";
const COMMUNITY_SNAPSHOTS = "communitySnapshots";

export async function listSeriesRuns(): Promise<SeriesRunDoc[]> {
  const snap = await adminDb.collection(SERIES_RUNS).get();
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SeriesRunDoc, "id">) }));
}

export async function completeSeriesRun(input: {
  outputId: string;
  run: number;
  completedDate: string;
  note?: string;
}): Promise<void> {
  const id = seriesRunKey(input.outputId, input.run);
  const data: Omit<SeriesRunDoc, "id"> = {
    outputId: input.outputId,
    run: input.run,
    completedDate: input.completedDate,
    createdAt: Date.now(),
    ...(input.note ? { note: input.note } : {}),
  };
  await adminDb.collection(SERIES_RUNS).doc(id).set(data);
}

export async function reopenSeriesRun(outputId: string, run: number): Promise<void> {
  await adminDb.collection(SERIES_RUNS).doc(seriesRunKey(outputId, run)).delete();
}

export async function listCommunitySnapshots(): Promise<CommunitySnapshotDoc[]> {
  const snap = await adminDb.collection(COMMUNITY_SNAPSHOTS).orderBy("date", "asc").get();
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<CommunitySnapshotDoc, "id">),
  }));
}

export async function addCommunitySnapshot(input: {
  outputId: string;
  date: string;
  count: number;
  note?: string;
}): Promise<void> {
  await adminDb.collection(COMMUNITY_SNAPSHOTS).add({
    outputId: input.outputId,
    date: input.date,
    count: input.count,
    createdAt: Date.now(),
    ...(input.note ? { note: input.note } : {}),
  });
}

export async function deleteCommunitySnapshot(id: string): Promise<void> {
  await adminDb.collection(COMMUNITY_SNAPSHOTS).doc(id).delete();
}
