import "server-only";
import { createHash } from "crypto";
import { headers } from "next/headers";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebaseAdmin";

const COLLECTION = "rateLimits";

/**
 * IP klienta z hlaviček (App Hosting / Cloud Run za Google LB nastaví x-forwarded-for).
 * Pozor: první položku x-forwarded-for může klient podvrhnout, limit podle IP proto
 * zastaví jen jednoduché boty. Proti zahlcení se formuláře chrání ještě limitem
 * celkovým (scope "global") a podle e-mailu (viz checkRateLimit s klíčem).
 */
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
  opts: { max: number; windowMs: number },
  // Bez klíče se limituje podle IP; s klíčem (např. e-mail, "global") podle něj.
  key?: string
): Promise<boolean> {
  const id = key === undefined ? clientIp() : hashKey(key);
  const ref = adminDb.collection(COLLECTION).doc(`${bucket}:${id}`);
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

// Klíč do id dokumentu: e-mail může obsahovat znaky, které id nepovoluje (/),
// a v kolekci rateLimits nechceme ukládat e-maily v čitelné podobě.
function hashKey(key: string): string {
  return createHash("sha256").update(key.trim().toLowerCase()).digest("hex").slice(0, 32);
}

const MINUTE = 60 * 1000;

/**
 * Limity veřejného formuláře: podle IP, celkově za formulář a volitelně podle
 * e-mailu (proti rozesílání potvrzení na cizí adresu). Vrací true, pokud je
 * požadavek povolený.
 */
export async function checkFormRateLimits(
  form: string,
  limits: { perIp: number; global: number; perEmail?: number },
  email?: string
): Promise<boolean> {
  if (!(await checkRateLimit(form, { max: limits.perIp, windowMs: 15 * MINUTE }))) return false;
  if (!(await checkRateLimit(`${form}-global`, { max: limits.global, windowMs: 10 * MINUTE }, "global"))) return false;
  if (email && limits.perEmail !== undefined) {
    if (!(await checkRateLimit(`${form}-email`, { max: limits.perEmail, windowMs: 60 * MINUTE }, email))) return false;
  }
  return true;
}
