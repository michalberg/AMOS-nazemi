import "server-only";
import { getEventById } from "./events";
import { promoteSubstitutes } from "./registrations";
import { sendEmail } from "./email";
import { notifySlack, slackEscape } from "./slack";
import { applyEmailTokens } from "./constants";
import { baseUrl } from "@/config/organizace";

/**
 * Obsadí volná místa akce náhradníky (nejdřív přihlášení první) a pošle jim
 * e-mail s potvrzením účasti. Volá se po odhlášení účastníka, po změně stavu
 * v adminu a po úpravě akce (např. zvýšení kapacity). Chyby jen loguje.
 */
export async function fillFreedPlaces(eventId: string): Promise<number> {
  try {
    const promoted = await promoteSubstitutes(eventId);
    if (promoted.length === 0) return 0;
    const event = await getEventById(eventId);
    if (!event) return promoted.length;
    for (const r of promoted) {
      if (r.email) {
        const body =
          `Dobrý den,\n\nna akci „${event.name}“ se uvolnilo místo a jste nyní přihlášeni ` +
          `jako účastník/účastnice.\n\n` +
          applyEmailTokens(event.confirmationEmailText, event.name) +
          `\n\nOdkaz na odhlášení:\n${baseUrl()}/zrusit/${r.cancelToken}`;
        try {
          await sendEmail({ to: r.email, subject: `Uvolnilo se místo: ${event.name}`, text: body });
        } catch (err) {
          console.error("E-mail náhradníkovi selhal:", err);
        }
      }
    }
    await notifySlack(
      `:arrow_up: Na akci *${slackEscape(event.name)}* postoupili náhradníci: ` +
        promoted.map((r) => slackEscape(`${r.firstName} ${r.lastName}`)).join(", ")
    );
    return promoted.length;
  } catch (err) {
    console.error("Postup náhradníků selhal:", err);
    return 0;
  }
}
