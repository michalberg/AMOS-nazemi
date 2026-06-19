import { notFound, redirect } from "next/navigation";
import { getEventByNumber } from "@/lib/events";

export const dynamic = "force-dynamic";

// Krátká URL pro projekci na akci: akce.faktaoklimatu.cz/{číslo}
// → přesměruje na formulář zpětné vazby dané akce.
// Statické cesty (/akce, /zpetna-vazba, /admin, /zrusit) mají v Next.js přednost,
// takže tato dynamická routa chytá jen jednoduché kořenové cesty typu "/1".
export default async function ShortLinkPage({
  params,
}: {
  params: { code: string };
}) {
  const num = Number(params.code);
  if (!Number.isInteger(num) || num <= 0) notFound();

  const event = await getEventByNumber(num);
  if (!event) notFound();

  redirect(`/zpetna-vazba/${event.slug}`);
}
