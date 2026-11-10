"use server";

import { getEventBySlug } from "@/lib/events";
import { createFeedback } from "@/lib/feedback";
import { subscribeToEcomail } from "@/lib/ecomail";
import { feedbackSchema } from "@/lib/validation";
import { checkFormRateLimits } from "@/lib/rateLimit";

export interface FeedbackState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function submitFeedback(
  _prev: FeedbackState,
  formData: FormData
): Promise<FeedbackState> {
  // Honeypot proti botům – tváříme se jako úspěch, nic neuložíme.
  if (String(formData.get("website") ?? "").trim() !== "") {
    return { ok: true };
  }

  // Dotazník vyplňuje celý sál přes QR kód, často z jedné Wi-Fi (jedna IP).
  if (!(await checkFormRateLimits("feedback", { perIp: 100, global: 300 }))) {
    return { ok: false, error: "Příliš mnoho pokusů. Zkuste to prosím za chvíli." };
  }

  const slug = String(formData.get("slug") ?? "");
  const event = await getEventBySlug(slug);
  if (!event) return { ok: false, error: "Akce nebyla nalezena." };

  const parsed = feedbackSchema.safeParse({
    q1: formData.get("q1"),
    q2: formData.get("q2"),
    q3: formData.get("q3"),
    q4: formData.get("q4"),
    q5: formData.get("q5") || undefined,
    q6: formData.get("q6") || undefined,
    email: formData.get("email") || "",
    newsletterConsent: formData.get("newsletterConsent") === "on",
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] = issue.message;
    return { ok: false, error: "Zkontrolujte prosím odpovědi.", fieldErrors };
  }

  const data = parsed.data;
  const email = data.email && data.email.length > 0 ? data.email : undefined;

  await createFeedback({
    eventId: event.id,
    q1: data.q1,
    q2: data.q2,
    q3: data.q3,
    q4: data.q4,
    q5: data.q5,
    q6: data.q6,
    email,
    newsletterConsent: data.newsletterConsent,
  });

  // Newsletter (oddíl 2) – jen pokud zadal e-mail a zaškrtl souhlas
  if (email && data.newsletterConsent) {
    await subscribeToEcomail({ email, firstName: "", lastName: "" });
  }

  return { ok: true };
}
