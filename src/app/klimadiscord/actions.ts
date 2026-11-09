"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { ORGANIZATION } from "@/config/organizace";
import { communitySignupOutput } from "@/lib/zpp";
import { createCommunityMember } from "@/lib/communityMembers";
import { checkRateLimit } from "@/lib/rateLimit";
import { notifySlack } from "@/lib/slack";
import { subscribeToEcomail } from "@/lib/ecomail";
import { sendEmail } from "@/lib/email";
import { ageCategorySchema } from "@/lib/validation";
import { AGE_CATEGORY_LABELS } from "@/lib/types";

export interface CommunitySignupState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const nameField = (label: string) =>
  z.string().trim().min(1, `Vyplňte ${label}.`).max(100).regex(/^[^\r\n]+$/, "Pole obsahuje neplatné znaky.");

const signupSchema = z.object({
  firstName: nameField("jméno"),
  lastName: nameField("příjmení"),
  email: z.string().trim().toLowerCase().email("Zadejte platný e-mail.").max(254),
  ageCategory: ageCategorySchema,
  discordName: z.string().trim().max(100).regex(/^[^\r\n]*$/).optional(),
  newsletterConsent: z.boolean(),
});

// Slack mrkdwn: <…> jsou odkazy a zmínky (<!channel>) – z uživatelského vstupu je escapovat.
function slackEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function str(v: FormDataEntryValue | null): string | undefined {
  const s = typeof v === "string" ? v.trim() : "";
  return s ? s.slice(0, 200) : undefined;
}

export async function submitCommunitySignup(
  _prev: CommunitySignupState,
  formData: FormData
): Promise<CommunitySignupState> {
  const output = communitySignupOutput();
  if (!output?.communitySignup) return { ok: false, error: "Registrace není dostupná." };
  const inviteUrl = output.communitySignup.inviteUrl;

  // Honeypot – boti vyplní skryté pole; tváříme se jako úspěch, nic neukládáme.
  if (String(formData.get("website") ?? "").trim() !== "") {
    return inviteUrl ? redirect(inviteUrl) : { ok: true };
  }
  // Velkorysý limit – registrovat se může celá třída nebo skupina za jednou IP.
  if (!(await checkRateLimit("community-signup", { max: 40, windowMs: 15 * 60 * 1000 }))) {
    return { ok: false, error: "Příliš mnoho pokusů. Zkuste to prosím za chvíli." };
  }

  const parsed = signupSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    ageCategory: Number(formData.get("ageCategory")),
    discordName: str(formData.get("discordName")),
    newsletterConsent: formData.get("newsletterConsent") === "on",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { ok: false, error: "Zkontrolujte prosím formulář.", fieldErrors };
  }
  const data = parsed.data;

  // Kdo už je registrovaný, dostane rovnou pozvánku – bez duplicitního záznamu.
  const created = await createCommunityMember({
      outputId: output.id,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      ageCategory: data.ageCategory,
      newsletterConsent: data.newsletterConsent,
      utm: {
        source: str(formData.get("utm_source")),
        medium: str(formData.get("utm_medium")),
        campaign: str(formData.get("utm_campaign")),
        term: str(formData.get("utm_term")),
        content: str(formData.get("utm_content")),
      },
      ...(data.discordName ? { discordName: data.discordName } : {}),
  });

  // Souhlas s newsletterem platí i u opakované registrace.
  if (data.newsletterConsent) {
    await subscribeToEcomail({ email: data.email, firstName: data.firstName, lastName: data.lastName });
  }

  if (created) {
    await notifySlack(
      `:speech_balloon: Nová registrace do komunity *${output.communitySignup.title}*\n` +
        `${slackEscape(data.firstName)} ${slackEscape(data.lastName)} – ${slackEscape(data.email)}` +
        (data.discordName ? ` · Discord: ${slackEscape(data.discordName)}` : "") +
        ` · ${AGE_CATEGORY_LABELS[data.ageCategory]}`
    );

    // Potvrzení s odkazem na pozvánku, ať se k ní člověk může vrátit.
    if (inviteUrl) {
      try {
        await sendEmail({
          to: data.email,
          subject: `Registrace do komunity ${output.communitySignup.title}`,
          text:
            `Děkujeme za registraci do komunity ${output.communitySignup.title}.\n\n` +
            `Pozvánka na Discord server:\n${inviteUrl}\n\n` +
            `V případě dotazů nám napište na ${ORGANIZATION.contactEmail}.\n\n` +
            `${ORGANIZATION.texts.emailSignature}`,
        });
      } catch (err) {
        console.error("Odeslání potvrzení registrace do komunity selhalo:", err);
      }
    }
  }

  // Po registraci rovnou do onboardingu na Discordu.
  if (inviteUrl) redirect(inviteUrl);
  return { ok: true };
}
