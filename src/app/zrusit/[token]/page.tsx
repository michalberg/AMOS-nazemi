import Header from "@/components/Header";
import { getRegistrationByToken } from "@/lib/registrations";
import { getEventById } from "@/lib/events";
import CancelButton from "./CancelButton";
import { ORGANIZATION } from "@/config/organizace";
import { hasEventStarted } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: `Zrušení účasti – ${ORGANIZATION.name}` };

export default async function CancelPage({
  params,
}: {
  params: { token: string };
}) {
  const reg = await getRegistrationByToken(params.token);
  const event = reg ? await getEventById(reg.eventId) : null;

  return (
    <>
      <Header />
      <main className="mx-auto max-w-content px-5 py-12">
        <div className="rounded-xl bg-white p-8 shadow-sm">
          {!reg || !event ? (
            <>
              <h1 className="text-2xl font-bold text-dark">Přihláška nenalezena</h1>
              <p className="mt-2 text-muted">
                Odkaz na zrušení účasti je neplatný nebo už byl použit.
              </p>
            </>
          ) : reg.status === "cancelled" ? (
            <>
              <h1 className="text-2xl font-bold text-dark">Účast je již zrušená</h1>
              <p className="mt-2 text-muted">
                Vaše účast na akci „{event.name}“ byla zrušena. Děkujeme za informaci.
              </p>
            </>
          ) : hasEventStarted(event) ? (
            <>
              <h1 className="text-2xl font-bold text-dark">Akce už začala</h1>
              <p className="mt-2 text-muted">
                Akce „{event.name}“ už začala nebo proběhla, účast proto už nejde zrušit. Pokud
                jste se jí nezúčastnili, nemusíte nic dalšího dělat.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-dark">Zrušit účast</h1>
              <p className="mt-2 text-ink">
                Opravdu chcete zrušit svou účast na akci{" "}
                <strong>„{event.name}“</strong>?
              </p>
              <p className="mt-1 text-sm text-muted">
                Místo se tak uvolní a dostane ho první náhradník v pořadí. Tento krok nelze vrátit –
                pro opětovné přihlášení byste museli vyplnit formulář znovu.
              </p>
              <div className="mt-6">
                <CancelButton token={params.token} />
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
