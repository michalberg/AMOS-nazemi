"use server";

import { getEventBySlug } from "@/lib/events";
import {
  createRegistration,
  markEcomailSynced,
} from "@/lib/registrations";
import { sendEmail } from "@/lib/email";
import { notifySlack, slackEscape } from "@/lib/slack";
import { subscribeToEcomail } from "@/lib/ecomail";
import { registrationSchema } from "@/lib/validation";
import { checkFormRateLimits } from "@/lib/rateLimit";
import { fillFreedPlaces } from "@/lib/substitutes";
import { isRegistrationClosed } from "@/lib/utils";
import {
  applyEmailTokens,
  confirmationSubject,
  substituteSubject,
} from "@/lib/constants";
import { AGE_CATEGORY_LABELS, EVENT_TYPE_LABELS, STATUS_LABELS } from "@/lib/types";
import { baseUrl as getBaseUrl } from "@/config/organizace";
import { ORGANIZATION } from "@/config/organizace";

export interface SubmitState {
  ok: boolean;
  status?: "participant" | "substitute";
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function submitRegistration(
  _prev: SubmitState,
  formData: FormData
): Promise<SubmitState> {
  // Honeypot: skryté pole, které vyplní jen boti. Tváříme se jako úspěch,
  // ať robot nepozná, že byl odhalen – ale nic neuložíme ani neodešleme.
  if (String(formData.get("website") ?? "").trim() !== "") {
    return { ok: true, status: "participant" };
  }

  // Rate limit podle IP, celkově a podle e-mailu – ochrana proti spamu přihlášek,
  // zaplnění kapacity a rozesílání potvrzení na cizí adresy.
  if (
    !(await checkFormRateLimits(
      "registration",
      { perIp: 10, global: 120, perEmail: 5 },
      String(formData.get("email") ?? "")
    ))
  ) {
    return { ok: false, error: "Příliš mnoho pokusů. Zkuste to prosím za chvíli." };
  }

  const slug = String(formData.get("slug") ?? "");
  const event = await getEventBySlug(slug);
  if (!event) return { ok: false, error: "Akce nebyla nalezena." };

  if (isRegistrationClosed(event) || event.registrationClosed) {
    return { ok: false, error: "Registrace na tuto akci je již uzavřená." };
  }

  const parsed = registrationSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    aboutYou: formData.get("aboutYou") || undefined,
    ageCategory: Number(formData.get("ageCategory")) as 1 | 2 | 3,
    newsletterConsent: formData.get("newsletterConsent") === "on",
    utm: {
      source: str(formData.get("utm_source")),
      medium: str(formData.get("utm_medium")),
      campaign: str(formData.get("utm_campaign")),
      term: str(formData.get("utm_term")),
      content: str(formData.get("utm_content")),
    },
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { ok: false, error: "Zkontrolujte prosím formulář.", fieldErrors };
  }

  const data = parsed.data;

  // Pozn.: záměrně NEblokujeme opakovaný e-mail na akci – legitimní je sdílený
  // e-mail (pár/rodina) nebo přihlášení kolegy. Spam řeší rate limit + honeypot.

  // 1) Uložení v transakci → určí status účastník/náhradník
  const result = await createRegistration({
    eventId: event.id,
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    aboutYou: data.aboutYou,
    ageCategory: data.ageCategory,
    newsletterConsent: data.newsletterConsent,
    utm: data.utm,
    respectQueue: true,
  });
  // Nový zájemce se zařadil za čekající náhradníky – je-li volné místo,
  // dostane ho nejstarší z nich.
  if (result.status === "substitute") await fillFreedPlaces(event.id);

  // 2) Potvrzovací / náhradnický e-mail
  const isSubstitute = result.status === "substitute";
  const subject = isSubstitute
    ? substituteSubject(event.name)
    : confirmationSubject(event.name);
  const rawBody = isSubstitute ? event.substituteEmailText : event.confirmationEmailText;
  const baseUrl = getBaseUrl();
  const cancelLine = `\n\nOdkaz na odhlášení:\n${baseUrl}/zrusit/${result.cancelToken}`;
  const body = applyEmailTokens(rawBody, event.name) + cancelLine;
  try {
    await sendEmail({ to: data.email, subject, text: body });
  } catch (err) {
    console.error("Odeslání potvrzovacího e-mailu selhalo:", err);
  }

  // 3) Slack notifikace
  await notifySlack(
    `:wave: Nová přihláška na *${slackEscape(event.name)}* (${EVENT_TYPE_LABELS[event.eventType]})\n` +
      `${slackEscape(data.firstName)} ${slackEscape(data.lastName)} – ${slackEscape(data.email)}\n` +
      `Status: *${STATUS_LABELS[result.status]}* · obsazenost ${event.participantCount + (isSubstitute ? 0 : 1)}/${event.capacity}` +
      (data.aboutYou ? `\n:memo: O sobě: ${slackEscape(data.aboutYou)}` : "")
  );

  // 4) Ecomail (pouze při souhlasu)
  if (data.newsletterConsent) {
    const synced = await subscribeToEcomail({
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
    });
    if (synced) await markEcomailSynced(result.id);
  }

  // 5) Notifikační e-mail administrátorovi se všemi vyplněnými údaji
  const notifyTo = process.env.ADMIN_NOTIFY_EMAIL ?? ORGANIZATION.adminNotifyEmail;
  const utm = data.utm ?? {};
  const utmLines =
    Object.entries(utm)
      .filter(([, v]) => v)
      .map(([k, v]) => `  ${k}: ${v}`)
      .join("\n") || "  (žádné)";
  const occupancy = `${event.participantCount + (isSubstitute ? 0 : 1)}/${event.capacity}`;
  const notifyBody = [
    `Nová přihláška na akci: ${event.name}`,
    `Typ akce: ${EVENT_TYPE_LABELS[event.eventType]}`,
    `Status: ${STATUS_LABELS[result.status]}`,
    `Obsazenost: ${occupancy}`,
    ``,
    `Jméno: ${data.firstName} ${data.lastName}`,
    `E-mail: ${data.email}`,
    `Věková kategorie: ${AGE_CATEGORY_LABELS[data.ageCategory]}`,
    `Více o sobě: ${data.aboutYou || "(neuvedeno)"}`,
    `Newsletter: ${data.newsletterConsent ? "ano" : "ne"}`,
    `Čas přihlášení: ${new Date().toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })}`,
    ``,
    `UTM parametry:`,
    utmLines,
  ].join("\n");
  try {
    await sendEmail({
      to: notifyTo,
      subject: `Nová přihláška: ${event.name} – ${data.firstName} ${data.lastName}`,
      text: notifyBody,
    });
  } catch (err) {
    console.error("Notifikační e-mail administrátorovi selhal:", err);
  }

  return { ok: true, status: result.status };
}

function str(v: FormDataEntryValue | null): string | undefined {
  const s = v == null ? "" : String(v).trim();
  return s ? s.slice(0, 200) : undefined;
}
