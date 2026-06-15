import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getIndicators } from "@/lib/indicators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: string): string {
  let v = value ?? "";
  // Ochrana proti CSV/formula injection: buňka začínající =, +, -, @ (nebo tab/CR)
  // by se v Excelu mohla vyhodnotit jako vzorec. Předřadíme apostrof → bere se text.
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  if (/[";\n]/.test(v)) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Nepřihlášeno." }, { status: 401 });
  }

  const { people } = await getIndicators();

  const header = ["Jméno", "Příjmení", "E-mail", "Akce", "Počet akcí"];
  const rows = people.map((p) =>
    [p.firstName, p.lastName, p.email, p.events.join(" | "), String(p.count)]
      .map(csvCell)
      .join(";")
  );
  // BOM kvůli správné diakritice v Excelu, oddělovač ; (české Excel prostředí)
  const csv = "﻿" + [header.map(csvCell).join(";"), ...rows].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="indikatory.csv"',
    },
  });
}
