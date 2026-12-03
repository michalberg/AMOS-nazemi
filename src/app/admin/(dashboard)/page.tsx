import Link from "next/link";
import { listEvents } from "@/lib/events";
import { demoDataCount, demoDataEnabled } from "@/lib/demoData";
import DemoDataPanel from "./DemoDataPanel";
import { EVENT_TYPE_LABELS } from "@/lib/types";
import { formatEventDate, isRegistrationClosed } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const events = await listEvents();
  const now = new Date();
  // Testovací data jen proti emulátoru nebo s DEMO_DATA_ENABLED=true.
  const demoCount = demoDataEnabled() ? await demoDataCount() : null;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-dark">Akce</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted">
            Akce s účastníky (přednášky, pobyty, exkurze, programy…): založení a zveřejnění
            přihlášky, seznam přihlášených, prezenční listina, doplnění účastníků po akci
            a zpětná vazba. Postup krok za krokem je v{" "}
            <Link href="/admin/napoveda" className="text-accent hover:underline">
              nápovědě
            </Link>
            .
          </p>
        </div>
        <Link
          href="/admin/akce/nova"
          className="rounded-lg bg-accent px-4 py-2 font-bold text-white hover:bg-accent/90"
        >
          + Nová akce
        </Link>
      </div>

      {events.length === 0 ? (
        <p className="mt-8 rounded-lg bg-white p-6 text-muted">
          Zatím nemáte žádné akce. Začněte tlačítkem „Nová akce“.
        </p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Akce</th>
                <th className="px-4 py-3 font-medium">Typ</th>
                <th className="px-4 py-3 font-medium">Termín</th>
                <th className="px-4 py-3 font-medium">Obsazenost</th>
                <th className="px-4 py-3 font-medium">Stav</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => {
                const closed = isRegistrationClosed(e, now) || !!e.registrationClosed;
                return (
                  <tr key={e.id} className="border-b border-black/5 last:border-0">
                    <td className="px-4 py-3">
                      <Link href={`/admin/akce/${e.id}`} className="font-medium text-accent hover:underline">
                        {e.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted">{EVENT_TYPE_LABELS[e.eventType]}</td>
                    <td className="px-4 py-3 text-muted">{formatEventDate(e)}</td>
                    <td className="px-4 py-3">
                      <span className={e.participantCount >= e.capacity ? "font-bold text-red-600" : "font-bold text-ink"}>
                        {e.participantCount}/{e.capacity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${closed ? "bg-black/10 text-muted" : "bg-green-100 text-green-800"}`}>
                        {closed ? "uzavřeno" : "otevřeno"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/akce/${e.id}/zpetna-vazba`}
                        className="text-xs text-accent hover:underline"
                      >
                        Zpětná vazba
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {demoCount !== null ? <DemoDataPanel count={demoCount} /> : null}
    </div>
  );
}
