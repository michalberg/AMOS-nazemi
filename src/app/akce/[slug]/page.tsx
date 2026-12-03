import type { Metadata } from "next";
import { newsletterEnabled } from "@/lib/ecomail";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import OpjakPublicity from "@/components/OpjakPublicity";
import CapacityIndicator from "@/components/CapacityIndicator";
import RegistrationForm from "./RegistrationForm";
import { getEventBySlug } from "@/lib/events";
import { EVENT_TYPE_LABELS } from "@/lib/types";
import {
  EVENT_TIME_ZONE,
  formatEventDate,
  isFull,
  isRegistrationClosed,
  registrationCloseAt,
} from "@/lib/utils";
import { ORGANIZATION, baseUrl } from "@/config/organizace";

export const dynamic = "force-dynamic";

const BASE_URL = baseUrl();

function plainText(html: string): string {
  return decodeEntities(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

// Dekóduje běžné HTML entity (např. zbytky z dřívějšího vkládání textu)
function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const event = await getEventBySlug(params.slug);
  if (!event) return { title: `Akce nenalezena – ${ORGANIZATION.name}` };

  const title = `${event.name} – registrační formulář`;
  const description =
    plainText(event.descriptionHtml) ||
    `${formatEventDate(event)}, ${event.location}. Registrace zdarma.`;
  const url = `${BASE_URL}/akce/${event.slug}`;
  // Vlastní obrázek, jinak automaticky generovaný (logo + název + termín)
  const ogImage = event.ogImageUrl || `${BASE_URL}/akce/${event.slug}/og`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: ORGANIZATION.name,
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    alternates: { canonical: url },
  };
}

export default async function EventPage({
  params,
}: {
  params: { slug: string };
}) {
  const event = await getEventBySlug(params.slug);
  if (!event) notFound();

  // „Akce již naplněna" tvrdě uzavře registraci (přebíjí vše ostatní)
  const closed = isRegistrationClosed(event) || !!event.registrationClosed;
  const closedReason: "full" | "deadline" = event.registrationClosed ? "full" : "deadline";
  // „Pouze náhradníci" se navenek chová stejně jako naplněná kapacita
  const full = isFull(event) || !!event.substitutesOnly;

  // Termín registrace zobrazíme jen pokud je explicitně nastavený
  const deadlineText = event.registrationDeadline
    ? registrationCloseAt(event).toLocaleString("cs-CZ", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: EVENT_TIME_ZONE,
      })
    : undefined;

  return (
    <>
      <Header />
      <main className="mx-auto max-w-content px-5 py-8">
        {/* Úvodní blok podle webu NaZemi: tmavá plocha s druhem akce, názvem,
            termínem a místem. */}
        <section className="bg-dark p-6 text-surface sm:p-8">
          <span className="inline-block rounded-full border border-surface/50 px-3 py-1 text-xs font-medium">
            {EVENT_TYPE_LABELS[event.eventType]}
          </span>
          <h1 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">{event.name}</h1>
          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
            <HeroItem icon={<CalendarIcon />} label="Kdy">
              {formatEventDate(event)}
            </HeroItem>
            <HeroItem icon={<PinIcon />} label="Kde">
              {event.isOnline
                ? `Online${event.location ? ` – ${event.location}` : ""}`
                : event.location}
            </HeroItem>
            {event.lecturers ? (
              <HeroItem icon={<UserIcon />} label="Lektoruje">
                {event.lecturers}
              </HeroItem>
            ) : null}
          </dl>
        </section>

        {event.descriptionHtml ? (
          <section className="mt-8 whitespace-pre-line leading-relaxed text-ink">
            {decodeEntities(event.descriptionHtml)}
          </section>
        ) : null}

        {!full && !closed ? (
          <CapacityIndicator capacity={event.capacity} taken={event.participantCount} />
        ) : null}

        {event.moreInfoUrl ? (
          <p className="mt-4">
            <a
              href={event.moreInfoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline"
            >
              Více informací o akci →
            </a>
          </p>
        ) : null}

        <div className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          <RegistrationForm
            slug={event.slug}
            closed={closed}
            closedReason={closedReason}
            full={full}
            deadlineText={deadlineText}
            isOpjak={event.isOpjak !== false}
            newsletter={newsletterEnabled()}
            eventName={event.name}
            eventDate={event.date}
            startTime={event.startTime}
            endTime={event.endTime}
            locationText={
              event.isOnline
                ? `Online${event.location ? ` – ${event.location}` : ""}`
                : event.location
            }
          />
        </div>

        {event.isOpjak !== false ? <OpjakPublicity /> : null}
      </main>
    </>
  );
}

function HeroItem({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-1 shrink-0 opacity-70">{icon}</span>
      <div>
        <dt className="sr-only">{label}</dt>
        <dd className="text-lg font-medium leading-snug">{children}</dd>
      </div>
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function DocIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h8M8 9h2" />
    </svg>
  );
}
