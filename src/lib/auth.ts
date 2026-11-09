import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminAuth } from "./firebaseAdmin";
import { ORGANIZATION } from "@/config/organizace";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 5; // 5 dní

export interface AdminUser {
  uid: string;
  email: string;
  name?: string;
}

function isAllowedEmail(email: string | undefined): boolean {
  if (!email) return false;
  const allow = (process.env.ADMIN_ALLOWED_DOMAIN ?? ORGANIZATION.adminAllowedDomain)
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const lower = email.toLowerCase();
  return allow.some((a) => (a.includes("@") ? lower === a : lower.endsWith(`@${a}`)));
}

/** Vrátí přihlášeného admina nebo null. Ověřuje session cookie přes Admin SDK. */
export async function getSessionUser(): Promise<AdminUser | null> {
  const cookie = cookies().get(SESSION_COOKIE)?.value;
  if (!cookie) return null;
  try {
    const decoded = await adminAuth.verifySessionCookie(cookie, true);
    if (!isAllowedEmail(decoded.email)) return null;
    return { uid: decoded.uid, email: decoded.email!, name: decoded.name };
  } catch {
    return null;
  }
}

/** Vyžaduje přihlášeného admina, jinak přesměruje na login. */
export async function requireAdmin(): Promise<AdminUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  return user;
}

export { isAllowedEmail };
