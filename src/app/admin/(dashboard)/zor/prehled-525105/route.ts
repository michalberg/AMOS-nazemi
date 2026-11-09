import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { loadReportingData, parsePeriod } from "@/lib/reportingData";
import { buildPrehled525105 } from "@/lib/zorPrilohy";
import { zorNumberForDate } from "@/lib/zpp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Povinná příloha ZoR vyplněná do oficiálního vzoru – kumulativně k datu "do".
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Nepřihlášeno." }, { status: 401 });
  }
  const url = new URL(req.url);
  const { to } = parsePeriod({ od: "", do: url.searchParams.get("do") ?? undefined });
  const buffer = await buildPrehled525105(await loadReportingData(), to);
  const zor = zorNumberForDate(to);
  const filename = `Prehled-ucastniku-525105${zor ? `_ZoR${zor}` : ""}_k_${to}.xlsx`;

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
