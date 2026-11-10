import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getEventBySlug } from "@/lib/events";
import { EVENT_TYPE_LABELS } from "@/lib/types";
import { formatEventDate } from "@/lib/utils";
import { ORGANIZATION } from "@/config/organizace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function toArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

export async function GET(
  _req: Request,
  { params }: { params: { slug: string } }
) {
  const event = await getEventBySlug(params.slug);
  if (!event) return new Response("Not found", { status: 404 });

  const pub = path.join(process.cwd(), "public");
  const [logo, font, fontBold] = await Promise.all([
    readFile(path.join(pub, ORGANIZATION.logo.file)),
    readFile(path.join(pub, "fonts", "DejaVuSans.ttf")),
    readFile(path.join(pub, "fonts", "DejaVuSans-Bold.ttf")),
  ]);
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: ORGANIZATION.colors.surface,
          padding: "64px",
          fontFamily: "DejaVu",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} alt="" height={120} />

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: ORGANIZATION.colors.accent,
            }}
          >
            {EVENT_TYPE_LABELS[event.eventType]}
          </div>
          <div
            style={{
              fontSize: 62,
              fontWeight: 700,
              lineHeight: 1.1,
              color: ORGANIZATION.colors.dark,
              marginTop: 12,
            }}
          >
            {event.name}
          </div>
          <div style={{ display: "flex", fontSize: 32, color: ORGANIZATION.colors.ink, marginTop: 24 }}>
            {formatEventDate(event)}
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 24, color: ORGANIZATION.colors.muted }}>
          {new URL(ORGANIZATION.website).host} · Účast zdarma
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "DejaVu", data: toArrayBuffer(font), weight: 400 },
        { name: "DejaVu", data: toArrayBuffer(fontBold), weight: 700 },
      ],
    }
  );
}
