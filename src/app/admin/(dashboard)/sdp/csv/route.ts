import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { loadReportingData, parsePeriod } from "@/lib/reportingData";
import { buildSdpReport, formatIskpNumber } from "@/lib/sdp";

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

// "Číslo" a "Cena/Sazba" = hodnoty k přepsání do ISKP (kumulativně k datu
// „do"); "Poznámka" je pomocný údaj (u RgŠ30 zvolená metrika).
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Nepřihlášeno." }, { status: 401 });
  }

  const url = new URL(req.url);
  const { to } = parsePeriod({
    od: url.searchParams.get("od") ?? undefined,
    do: url.searchParams.get("do") ?? undefined,
  });
  const report = buildSdpReport(await loadReportingData(), to);

  const header = ["Kód", "Číselník", "Číslo", "Cena/Sazba", "Text", "Poznámka"];
  const line = (cells: string[]) => cells.map(csvCell).join(";");
  const lines: string[] = [line(header)];

  for (const r of report.topics) {
    lines.push(line([r.code, r.name, formatIskpNumber(r.count), formatIskpNumber(r.price), r.text ?? "-", "počet akcí z 510 172"]));
  }
  for (const r of report.kinds) {
    lines.push(line([r.code, r.name, formatIskpNumber(r.count), "", r.text ?? "-", "počet akcí z 510 172"]));
  }
  for (const r of report.ageGroups) {
    lines.push(line([r.code, r.name, formatIskpNumber(r.percent), "", "-", `${r.count} akcí (procento)`]));
  }
  for (const r of report.channels) {
    lines.push(line([r.code, r.name, formatIskpNumber(r.reach), "", r.text ?? "-", r.metric]));
  }

  const csv = "﻿" + lines.join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sdp-${to}.csv"`,
    },
  });
}
