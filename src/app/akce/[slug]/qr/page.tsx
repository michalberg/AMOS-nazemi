import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getEventBySlug } from "@/lib/events";
import { ORGANIZATION, baseUrl } from "@/config/organizace";

export const dynamic = "force-dynamic";

const BASE_URL =
  baseUrl();

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const event = await getEventBySlug(params.slug);
  return {
    title: event ? `QR – zpětná vazba – ${event.name}` : "QR – zpětná vazba",
    robots: { index: false, follow: false },
  };
}

export default async function FeedbackQrPage({
  params,
}: {
  params: { slug: string };
}) {
  const event = await getEventBySlug(params.slug);
  if (!event) notFound();

  // Má-li akce pořadové číslo, použijeme krátkou URL (akce.faktaoklimatu.cz/{n}),
  // která přesměruje na formulář. Kratší URL = jednodušší QR + snazší přepsání.
  const url = event.eventNumber
    ? `${BASE_URL}/${event.eventNumber}`
    : `${BASE_URL}/zpetna-vazba/${event.slug}`;
  const displayUrl = url.replace(/^https?:\/\//, "");
  const qrSvg = await QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 1,
  });

  return (
    <main className="flex min-h-screen flex-col items-center justify-start gap-5 bg-white px-5 pb-6 pt-8 text-center">
      <div className="flex flex-col items-center gap-1">
        <p className="text-sm text-muted sm:text-base">{event.name}</p>
        <h1 className="text-3xl font-bold text-dark sm:text-4xl">
          Jak hodnotíte akci?
        </h1>
        <p className="mt-1 text-base text-muted sm:text-lg">
          Budeme rádi za vaši zpětnou vazbu — zabere jen 2 minuty
        </p>
      </div>

      <div className="relative w-full max-w-[min(52vh,440px)]">
        <div dangerouslySetInnerHTML={{ __html: qrSvg }} />
        <div className="absolute left-1/2 top-1/2 flex w-[20%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white p-[2%] shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ORGANIZATION.logoIcon.src}
            alt={ORGANIZATION.logoIcon.alt}
            className="w-full rounded-full"
          />
        </div>
      </div>

      <p className="text-sm text-muted">
        Nejde to? Otevřete <span className="font-medium text-dark">{displayUrl}</span>
      </p>
    </main>
  );
}
