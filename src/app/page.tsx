import Link from "next/link";
import Header from "@/components/Header";
import OpjakPublicity from "@/components/OpjakPublicity";
import { listEvents } from "@/lib/events";
import { formatEventDate, isRegistrationClosed } from "@/lib/utils";
import { ORGANIZATION } from "@/config/organizace";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const events = await listEvents();
  const now = new Date();
  const upcoming = events.filter((e) => !isRegistrationClosed(e, now));

  return (
    <>
      <Header />
      <main className="mx-auto max-w-content px-5 py-10">
        <h1 className="text-3xl font-bold text-accent">{ORGANIZATION.texts.homeHeading}</h1>
        <p className="mt-2 text-muted">
          Přihlašování na akce pořádané v rámci projektu OP JAK.
        </p>

        {upcoming.length === 0 ? (
          <p className="mt-8 rounded-lg bg-white p-6 text-muted">
            Aktuálně nejsou vypsané žádné akce s otevřenou registrací.
          </p>
        ) : (
          <ul className="mt-8 space-y-4">
            {upcoming.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/akce/${e.slug}`}
                  className="flex flex-col gap-3 rounded-lg bg-white p-5 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="min-w-0">
                    <span className="block text-lg font-bold text-dark">{e.name}</span>
                    <span className="mt-1 block text-sm text-muted">
                      {formatEventDate(e)} · {e.isOnline ? "online" : e.location}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white sm:self-center">
                    Více o akci →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <OpjakPublicity />

        <p className="mt-6 text-center text-xs text-muted">
          Více informací o tomto systému:{" "}
          <a href={`mailto:${ORGANIZATION.contactEmail}`} className="text-accent underline">
            {ORGANIZATION.contactEmail}
          </a>
          {ORGANIZATION.sourceCodeUrl ? (
            <>
              {" · "}
              <a
                href={ORGANIZATION.sourceCodeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline"
              >
                GitHub
              </a>
            </>
          ) : null}
          {" · "}
          licence{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/deed.cs"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline"
          >
            CC BY 4.0
          </a>
        </p>
      </main>
    </>
  );
}
