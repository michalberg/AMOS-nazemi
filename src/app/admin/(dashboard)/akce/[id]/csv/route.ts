import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getEventById } from "@/lib/events";
import { listRegistrationsByEvent } from "@/lib/registrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: string): string {
  let v = value ?? "";
  // Ochrana proti CSV/formula injection: buňka začínající =, +, -, @ (nebo tab/CR)
  // by se v Excelu mohla vyhodnotit jako vzorec. Předřadíme apostrof → bere se text.
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  if (/[",\n]/.test(v)) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

function slugify(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "akce"
  );
}

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Nepřihlášeno." }, { status: 401 });
  }

  const event = await getEventById(params.id);
  if (!event) {
    return NextResponse.json({ error: "Akce nenalezena." }, { status: 404 });
  }

  const regs = await listRegistrationsByEvent(params.id);
  // Bez e-mailu nejde do Zoomu předregistrovat (typicky offline účastníci).
  const participants = regs.filter((r) => r.status === "participant" && r.email.trim());

  const header = ["Email Address", "First Name", "Last Name"];
  const rows = participants.map((r) =>
    [r.email, r.firstName, r.lastName].map(csvCell).join(",")
  );
  // Oddělovač , (formát pro import registrací do Zoomu).
  // Bez BOM – Zoom by si jinak mohl splést první sloupec hlavičky; UTF-8 stačí na diakritiku.
  const csv = [header.map(csvCell).join(","), ...rows].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ucastnici-${slugify(event.slug || event.name)}.csv"`,
    },
  });
}
