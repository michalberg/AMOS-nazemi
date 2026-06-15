import "server-only";
import { headers } from "next/headers";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebaseAdmin";

const COLLECTION = "rateLimits";

/** IP klienta z hlaviček (App Hosting / Cloud Run za Google LB nastaví x-forwarded-for). */
function clientIp(): string {
  const h = headers();
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return h.get("x-real-ip") || "unknown";
}

/**
 * Jednoduchý rate limit v pevném okně (fixed window) podle IP, atomicky v transakci.
 * Vrací true, pokud je požadavek povolený, false při překročení limitu.
 * Dokument má id `bucket:ip`, takže se přepisuje (počet IP je shora omezený).
 * Pozn.: pro automatický úklid lze ve Firestore nastavit TTL politiku na pole `expireAt`.
 */
export async function checkRateLimit(
  bucket: string,
  opts: { max: number; windowMs: number }
): Promise<boolean> {
  const ip = clientIp();
  const ref = adminDb.collection(COLLECTION).doc(`${bucket}:${ip}`);
  const now = Date.now();

  try {
    return await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.exists ? (snap.data() as { windowStart: number; count: number }) : null;

      if (!data || now - data.windowStart > opts.windowMs) {
        tx.set(ref, {
          windowStart: now,
          count: 1,
          expireAt: new Date(now + opts.windowMs),
        });
        return true;
      }
      if (data.count >= opts.max) return false;
      tx.update(ref, { count: FieldValue.increment(1) });
      return true;
    });
  } catch (err) {
    // Při chybě raději propustit (rate limit nesmí shodit legitimní přihlášení).
    console.error("Rate limit selhal:", err);
    return true;
  }
}
