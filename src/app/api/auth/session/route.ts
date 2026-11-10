import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebaseAdmin";
import { isAllowedToken, SESSION_COOKIE, SESSION_MAX_AGE_MS } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { idToken } = await req.json().catch(() => ({ idToken: null }));
  if (!idToken) {
    return NextResponse.json({ error: "Chybí idToken." }, { status: 400 });
  }

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(idToken);
  } catch {
    return NextResponse.json({ error: "Neplatný token." }, { status: 401 });
  }

  if (!isAllowedToken(decoded)) {
    return NextResponse.json(
      { error: "Tento účet nemá přístup do administrace." },
      { status: 403 }
    );
  }

  const sessionCookie = await adminAuth.createSessionCookie(idToken, {
    expiresIn: SESSION_MAX_AGE_MS,
  });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: Math.floor(SESSION_MAX_AGE_MS / 1000),
    path: "/",
  });
  return res;
}

export async function DELETE(req: NextRequest) {
  // Odhlášení zneplatní i samotnou session (ne jen smaže cookie), aby ukradená
  // cookie nešla dál použít; ověření session probíhá s checkRevoked.
  const cookie = req.cookies.get(SESSION_COOKIE)?.value;
  if (cookie) {
    try {
      const decoded = await adminAuth.verifySessionCookie(cookie);
      await adminAuth.revokeRefreshTokens(decoded.sub);
    } catch {
      // neplatná nebo prošlá session – stačí smazat cookie
    }
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { maxAge: 0, path: "/" });
  return res;
}
