import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listCommunityMembers } from "@/lib/communityMembers";
import { pragueDate } from "@/lib/reporting";
import { AGE_CATEGORY_LABELS } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: string): string {
  let v = value ?? "";
  // Ochrana proti CSV/formula injection.
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  if (/[";\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

// Seznam členů komunity registrovaných formulářem (/klimadiscord).
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Nepřihlášeno." }, { status: 401 });
  }
  const members = await listCommunityMembers();
  const header = ["Datum registrace", "Příjmení", "Jméno", "E-mail", "Discord", "Věková kategorie", "Newsletter"];
  const rows = members.map((m) =>
    [
      pragueDate(m.createdAt),
      m.lastName,
      m.firstName,
      m.email,
      m.discordName ?? "",
      AGE_CATEGORY_LABELS[m.ageCategory] ?? "",
      m.newsletterConsent ? "ano" : "",
    ]
      .map(csvCell)
      .join(";")
  );
  const csv = "﻿" + [header.map(csvCell).join(";"), ...rows].join("\r\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="clenove-komunity.csv"`,
    },
  });
}
