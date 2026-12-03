import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventById } from "@/lib/events";
import { listRegistrationsByEvent } from "@/lib/registrations";
import { EVENT_TYPE_LABELS } from "@/lib/types";
import { getOutput } from "@/lib/zpp";
import { EVENT_TIME_ZONE, formatEventDate, registrationCloseAt } from "@/lib/utils";
import ParticipantsTable from "./ParticipantsTable";
import AttendanceUpload from "./AttendanceUpload";
import BulkAddForm from "./BulkAddForm";
import SendEmailForm from "./SendEmailForm";
import TestEmailButton from "./TestEmailButton";
import SendFeedbackEmailForm from "./SendFeedbackEmailForm";
import DeleteEventButton from "./DeleteEventButton";
import {
  defaultFeedbackEmail,
  EVENT_NAME_TOKEN,
  FEEDBACK_LINK_TOKEN,
  feedbackSubject,
} from "@/lib/constants";
import { baseUrl as getBaseUrl } from "@/config/organizace";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const event = await getEventById(params.id);
  if (!event) notFound();
  const regs = await listRegistrationsByEvent(params.id);
  const baseUrl = getBaseUrl();

  const active = regs.filter((r) => r.status !== "cancelled");
  const participants = active.filter((r) => r.status === "participant");
  const substitutes = active.filter((r) => r.status === "substitute");
  const noShows = active.filter((r) => r.status === "no-show");
  const processedCount = active.filter(
    (r) => typeof r.attendedMinutes === "number"
  ).length;
  const isPast = event.date < new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin" className="text-sm text-accent hover:underline">
          ← Zpět na seznam
        </Link>
        <div className="mt-2">
          <p className="text-sm uppercase tracking-wide text-accent">
            {EVENT_TYPE_LABELS[event.eventType]}
            {getOutput(event.eventType) ? (
              <span className="ml-2 normal-case tracking-normal text-muted">
                výstup {getOutput(event.eventType)!.code}
                {event.seriesRun ? `, ${event.seriesRun}. běh` : ""}
              </span>
            ) : null}
          </p>
          <h1 className="text-2xl font-bold text-dark">{event.name}</h1>
          {event.substitutesOnly ? (
            <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
              Režim „pouze náhradníci“ je zapnutý
            </span>
          ) : null}
          <p className="mt-1 text-muted">
            {formatEventDate(event)} · {event.isOnline ? "online" : event.location}
          </p>
          <p className="mt-1 text-sm text-muted">
            Registrace do:{" "}
            {registrationCloseAt(event).toLocaleString("cs-CZ", {
              timeZone: EVENT_TIME_ZONE,
            })}
          </p>
          <p className="mt-1 text-sm">
            Veřejná stránka:{" "}
            <Link href={`/akce/${event.slug}`} className="text-accent hover:underline" target="_blank">
              /akce/{event.slug}
            </Link>
          </p>
          {event.recordingUrl ? (
            <p className="mt-1 text-sm">
              Záznam:{" "}
              <a
                href={event.recordingUrl}
                className="text-accent hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                {event.recordingUrl}
              </a>
            </p>
          ) : null}
          {event.eventNumber ? (
            <p className="mt-1 text-sm">
              Zpětná vazba (projekce):{" "}
              <Link
                href={`/akce/${event.slug}/qr`}
                className="font-medium text-accent hover:underline"
                target="_blank"
              >
                QR kód →
              </Link>{" "}
              <span className="text-muted">
                krátká adresa{" "}
                <span className="font-medium text-dark">
                  {baseUrl.replace(/^https?:\/\//, "")}/{event.eventNumber}
                </span>
              </span>
            </p>
          ) : null}
        </div>

        {/* Ovládací řádek: statistiky + akce */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {isPast ? (
            <>
              <StatBox value={participants.length + noShows.length} label="přihlášených" />
              {processedCount > 0 ? (
                <>
                  <StatBox value={participants.length} label="zúčastnilo se" accent />
                  <StatBox value={noShows.length} label="nedorazilo" />
                </>
              ) : null}
              {substitutes.length > 0 ? (
                <StatBox value={substitutes.length} label="náhradníků" />
              ) : null}
            </>
          ) : (
            <>
              <StatBox value={`${event.participantCount}/${event.capacity}`} label="obsazenost" />
              {substitutes.length > 0 ? (
                <StatBox value={substitutes.length} label="náhradníků" />
              ) : null}
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/admin/akce/${event.id}/edit`}
              className="rounded-lg border border-accent px-3 py-2 text-sm font-medium text-accent hover:bg-accent/5"
            >
              Upravit
            </Link>
            <Link
              href={`/admin/akce/${event.id}/zpetna-vazba`}
              className="rounded-lg border border-accent px-3 py-2 text-sm font-medium text-accent hover:bg-accent/5"
            >
              Zpětná vazba
            </Link>
            <a
              href={`/admin/akce/${event.id}/csv`}
              className="rounded-lg border border-accent px-3 py-2 text-sm font-medium text-accent hover:bg-accent/5"
            >
              Stáhnout účastníky (CSV)
            </a>
            <a
              href={`/admin/akce/${event.id}/prezencni-listina`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-accent px-3 py-2 text-sm font-bold text-white hover:bg-accent/90"
            >
              Prezenční listina
            </a>
            <a
              href={`/admin/akce/${event.id}/prezencni-listina?varianta=prazdna`}
              target="_blank"
              rel="noopener noreferrer"
              title="Pro akce bez online registrace – účastníci vyplní jméno, e-mail, věk a podpis."
              className="rounded-lg border border-accent px-3 py-2 text-sm font-medium text-accent hover:bg-accent/5"
            >
              Prázdná listina s e-mailem
            </a>
          </div>
        </div>
      </div>

      <ParticipantsTable
        eventId={event.id}
        participants={participants}
        substitutes={substitutes}
        noShows={noShows}
        capacity={event.capacity}
      />

      {/* NaZemi: docházka ze Zoomu jen u online akcí (prezenční akce mají prezenční listinu). */}
      {event.isOnline || getOutput(event.eventType)?.form === "online" ? (
        <AttendanceUpload eventId={event.id} processedCount={processedCount} />
      ) : null}

      <BulkAddForm eventId={event.id} />

      <TestEmailButton />
      <SendEmailForm eventId={event.id} defaultSubject={`Informace k akci ${event.name}`} />

      <SendFeedbackEmailForm
        eventId={event.id}
        defaultSubject={feedbackSubject(event.name)}
        defaultBody={defaultFeedbackEmail()
          .split(EVENT_NAME_TOKEN)
          .join(event.name)
          .split(FEEDBACK_LINK_TOKEN)
          .join(`${baseUrl}/zpetna-vazba/${event.slug}`)}
      />

      <div className="border-t border-black/10 pt-6">
        <DeleteEventButton eventId={event.id} eventName={event.name} />
      </div>
    </div>
  );
}

function StatBox({
  value,
  label,
  accent,
}: {
  value: number | string;
  label: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-lg bg-white px-4 py-2 text-center shadow-sm">
      <div className={`text-xl font-bold ${accent ? "text-accent" : "text-dark"}`}>{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
