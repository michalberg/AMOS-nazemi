import type { Metadata } from "next";
import { newsletterEnabled } from "@/lib/ecomail";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import OpjakPublicity from "@/components/OpjakPublicity";
import FeedbackForm from "./FeedbackForm";
import { getEventBySlug } from "@/lib/events";
import { EVENT_TYPE_LABELS } from "@/lib/types";
import { formatEventDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const event = await getEventBySlug(params.slug);
  return { title: event ? `Zpětná vazba – ${event.name}` : "Zpětná vazba" };
}

export default async function FeedbackPage({
  params,
}: {
  params: { slug: string };
}) {
  const event = await getEventBySlug(params.slug);
  if (!event) notFound();

  return (
    <>
      <Header />
      <main className="mx-auto max-w-content px-5 py-8">
        <p className="text-sm font-bold uppercase tracking-wide text-accent">
          {EVENT_TYPE_LABELS[event.eventType]}
        </p>
        <h1 className="mt-1 text-3xl font-bold text-dark">{event.name}</h1>
        <p className="mt-1 text-muted">{formatEventDate(event)}</p>

        <div className="mt-8">
          <FeedbackForm slug={event.slug} newsletter={newsletterEnabled()} />
        </div>

        {event.isOpjak !== false ? <OpjakPublicity /> : null}
      </main>
    </>
  );
}
