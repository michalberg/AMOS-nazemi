import "server-only";
import { createHash } from "node:crypto";
import { adminDb } from "./firebaseAdmin";
import type { CommunityMemberDoc } from "./types";

// Členové online komunity registrovaní přes /klimadiscord (kolekce communityMembers).
const COLLECTION = "communityMembers";

export async function listCommunityMembers(): Promise<CommunityMemberDoc[]> {
  const snap = await adminDb.collection(COLLECTION).orderBy("createdAt", "asc").get();
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityMemberDoc, "id">) }));
}

// Id dokumentu odvozené z výstupu a e-mailu – stejný člověk nemůže vzniknout
// dvakrát ani při dvojím odeslání formuláře (create() selže na existujícím id).
function memberId(outputId: string, email: string): string {
  return createHash("sha256").update(`${outputId}|${email.trim().toLowerCase()}`).digest("hex").slice(0, 32);
}

/** Uloží člena; vrátí false, pokud už se stejným e-mailem registrovaný je. */
export async function createCommunityMember(
  data: Omit<CommunityMemberDoc, "id" | "createdAt">
): Promise<boolean> {
  const ref = adminDb.collection(COLLECTION).doc(memberId(data.outputId, data.email));
  try {
    await ref.create({ ...data, createdAt: Date.now() });
    return true;
  } catch (err) {
    // ALREADY_EXISTS (gRPC kód 6, přes REST případně 409) = už registrovaný
    const e = err as { code?: number | string; message?: string };
    if (e.code === 6 || e.code === 409 || /ALREADY_EXISTS/i.test(e.message ?? "")) return false;
    throw err;
  }
}
