import { createElement } from "react";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getEventById } from "@/lib/events";
import { listRegistrationsByEvent } from "@/lib/registrations";
import { AttendanceSheet } from "@/lib/pdf/AttendanceSheet";
import { registerPdfFontsOn } from "@/lib/pdf/registerFonts";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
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
  const participants = regs.filter((r) => r.status === "participant");

  let buffer: Buffer;
  try {
    // Načíst Font i renderToBuffer z JEDNOHO dynamického import()u – tím je
    // zaručeno, že registrace fontu i render použijí TUTÉŽ instanci FontStore.
    // Statický import je Next v standalone buildu rozděloval na dvě instance
    // (CJS/ESM dual-package), proto render font neviděl.
    const ReactPDF = await import("@react-pdf/renderer");
    registerPdfFontsOn(ReactPDF.Font);
    buffer = await ReactPDF.renderToBuffer(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      createElement(AttendanceSheet, { event, participants }) as any
    );
  } catch (err) {
    // DOČASNÁ DIAGNOSTIKA: vrátit konkrétní chybu místo generické 500.
    const e = err as Error;
    console.error("PDF render selhal:", e);
    return new NextResponse(
      `PDF render error:\n${e?.message}\n\n${e?.stack}`,
      { status: 500, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }

  const filename = `prezencni-listina-${slugify(event.name)}.pdf`;
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
    },
  });
}
