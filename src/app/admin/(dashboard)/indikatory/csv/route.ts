import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { loadReportingData, parsePeriod } from "@/lib/reportingData";
import { buildPeriodIndicators } from "@/lib/reporting";
import { AGE_CATEGORY_LABELS } from "@/lib/types";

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

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Nepřihlášeno." }, { status: 401 });
  }

  const url = new URL(req.url);
  const { from, to } = parsePeriod({
    od: url.searchParams.get("od") ?? undefined,
    do: url.searchParams.get("do") ?? undefined,
  });
  const ind = buildPeriodIndicators(await loadReportingData(), from, to);
  const newKeys = new Set(ind.personsInPeriod.map((p) => p.key));

  // Unikátní osoby (525 105) kumulativně k datu „do"; sloupec „Nový v období"
  // označuje přírůstek za sledované období.
  const header = [
    "Příjmení",
    "Jméno",
    "E-mail",
    "Věková kategorie",
    "První účast",
    "Číslo výstupu dle ZPP",
    "Nový v období",
    "Akce",
    "Počet akcí",
  ];
  const rows = ind.personsCumulative.map((p) =>
    [
      p.lastName,
      p.firstName,
      p.email,
      AGE_CATEGORY_LABELS[p.ageCategory] ?? "",
      p.firstDate,
      p.firstOutputCode,
      newKeys.has(p.key) ? "ano" : "",
      p.eventNames.join(" | "),
      String(p.eventNames.length),
    ]
      .map(csvCell)
      .join(";")
  );
  // BOM kvůli správné diakritice v Excelu, oddělovač ; (české Excel prostředí)
  const csv = "﻿" + [header.map(csvCell).join(";"), ...rows].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ucastnici-525105-${from ?? "zacatek"}-${to}.csv"`,
    },
  });
}
