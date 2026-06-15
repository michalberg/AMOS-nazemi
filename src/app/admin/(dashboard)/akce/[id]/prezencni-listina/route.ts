import { createElement } from "react";
import { NextRequest, NextResponse } from "next/server";
import { Font, renderToBuffer } from "@react-pdf/renderer";
import { getSessionUser } from "@/lib/auth";
import { getEventById } from "@/lib/events";
import { listRegistrationsByEvent } from "@/lib/registrations";
import { AttendanceSheet } from "@/lib/pdf/AttendanceSheet";
import { registerPdfFonts } from "@/lib/pdf/registerFonts";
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
    registerPdfFonts();
    buffer = await renderToBuffer(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      createElement(AttendanceSheet, { event, participants }) as any
    );
  } catch (err) {
    // DOČASNÁ DIAGNOSTIKA: vrátit konkrétní chybu místo generické 500,
    // ať víme, na čem PDF v App Hosting runtime padá (fonty / obrázek / ...).
    const e = err as Error;
    // Co render-time FontStore reálně vidí (interní metody, typovaný cast):
    const fontStore = Font as unknown as {
      getRegisteredFontFamilies?: () => string[];
      getRegisteredFonts?: () => Record<string, { sources?: unknown[] }>;
    };
    let fontDebug = "";
    try {
      const fams = fontStore.getRegisteredFontFamilies?.() ?? [];
      const reg = fontStore.getRegisteredFonts?.() ?? {};
      const dejavuSources = reg?.DejaVu?.sources?.length ?? "n/a";
      fontDebug = `\n\n[debug] registered families: [${fams.join(", ")}] | DejaVu sources: ${dejavuSources}`;
    } catch {
      fontDebug = "\n\n[debug] nelze přečíst stav FontStore";
    }
    console.error("PDF render selhal:", e);
    return new NextResponse(
      `PDF render error:\n${e?.message}\n\n${e?.stack}${fontDebug}`,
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
