import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listOpjakEvents } from "@/lib/events";
import { listOutputItems } from "@/lib/outputs";
import { buildSdpReport, formatIskpNumber, type SdpRow } from "@/lib/sdp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: string): string {
  let v = value ?? "";
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  if (/[";\n]/.test(v)) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

// "Číslo" = přesně hodnota k přepsání do ISKP; "Poznámka" je jen pomocný
// údaj pro orientaci (do ISKP se nepřepisuje).
function rowsToCsvLines(rows: SdpRow[]): string[] {
  return rows.map((r) =>
    [r.code, r.name, formatIskpNumber(r.count), r.text ?? "-", ""].map(csvCell).join(";")
  );
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Nepřihlášeno." }, { status: 401 });
  }

  const [events, outputs] = await Promise.all([listOpjakEvents(), listOutputItems()]);
  const report = buildSdpReport(events, outputs);

  const header = ["Kód", "Číselník", "Číslo", "Text", "Poznámka"];
  const lines: string[] = [header.map(csvCell).join(";")];

  lines.push(...rowsToCsvLines(report.topics));
  lines.push(...rowsToCsvLines(report.kinds));
  // U RgŠ29 se do "Číslo" píše procento akcí/výstupů v dané kategorii (ne počet).
  lines.push(
    ...report.ageGroups.map((r) =>
      ["OPJAK_RgŠ29", r.name, formatIskpNumber(r.percent), "-", `${r.count} akcí/výstupů`]
        .map(csvCell)
        .join(";")
    )
  );
  // U RgŠ30 se do "Číslo" píše počet interakcí (dosah), ne počet akcí/výstupů.
  lines.push(
    ...report.channels.map((r) =>
      ["OPJAK_RgŠ30", r.name, formatIskpNumber(r.reach), "-", `${r.count} akcí/výstupů`]
        .map(csvCell)
        .join(";")
    )
  );

  const csv = "﻿" + lines.join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="sdp.csv"',
    },
  });
}
