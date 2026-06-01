"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  createEvent,
  getEventById,
  slugExists,
  updateEvent,
  deleteEvent,
} from "@/lib/events";
import {
  bulkAddRegistrations,
  changeStatus,
  getRegistrationById,
  listRegistrationsByEvent,
  updateRegistration,
} from "@/lib/registrations";
import { sendEmail } from "@/lib/email";
import { applyEmailTokens, FEEDBACK_LINK_TOKEN } from "@/lib/constants";
import { eventSchema, parseBulkRows } from "@/lib/validation";
import type { AgeCategory, EventType, RegistrationStatus } from "@/lib/types";
import { slugify } from "@/lib/utils";

export interface EventFormState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

function parseEventForm(formData: FormData) {
  return eventSchema.safeParse({
    name: formData.get("name"),
    eventType: formData.get("eventType"),
    slug: formData.get("slug"),
    date: formData.get("date"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime") || "",
    location: formData.get("location"),
    isOnline: formData.get("isOnline") === "on",
    isOpjak: formData.get("isOpjak") === "on",
    descriptionHtml: String(formData.get("descriptionHtml") ?? ""),
    lecturers: formData.get("lecturers") || undefined,
    moreInfoUrl: formData.get("moreInfoUrl") || "",
    outputTypeAndNumber: formData.get("outputTypeAndNumber") || undefined,
    capacity: formData.get("capacity"),
    registrationClosed: formData.get("registrationClosed") === "on",
    substitutesOnly: formData.get("substitutesOnly") === "on",
    registrationDeadline: formData.get("registrationDeadline") || "",
    ogImageUrl: formData.get("ogImageUrl") || "",
    confirmationEmailText: formData.get("confirmationEmailText"),
    substituteEmailText: formData.get("substituteEmailText"),
  });
}

function toEventData(v: ReturnType<typeof eventSchema.parse>) {
  return {
    name: v.name,
    eventType: v.eventType as EventType,
    slug: v.slug,
    date: v.date,
    startTime: v.startTime,
    endTime: v.endTime || undefined,
    location: v.location,
    isOnline: v.isOnline,
    isOpjak: v.isOpjak,
    descriptionHtml: v.descriptionHtml,
    lecturers: v.lecturers || undefined,
    moreInfoUrl: v.moreInfoUrl || undefined,
    outputTypeAndNumber: v.outputTypeAndNumber || undefined,
    capacity: v.capacity,
    registrationClosed: v.registrationClosed,
    substitutesOnly: v.substitutesOnly,
    registrationDeadline: v.registrationDeadline || undefined,
    ogImageUrl: v.ogImageUrl || undefined,
    confirmationEmailText: v.confirmationEmailText,
    substituteEmailText: v.substituteEmailText,
  };
}

export async function createEventAction(
  _prev: EventFormState,
  formData: FormData
): Promise<EventFormState> {
  await requireAdmin();
  const parsed = parseEventForm(formData);
  if (!parsed.success) return zodToState(parsed.error);

  let slug = parsed.data.slug || slugify(parsed.data.name);
  if (await slugExists(slug)) {
    return { ok: false, fieldErrors: { slug: "Tento slug už existuje, zvolte jiný." } };
  }

  const id = await createEvent(toEventData({ ...parsed.data, slug }));
  revalidatePath("/admin");
  redirect(`/admin/akce/${id}`);
}

export async function updateEventAction(
  id: string,
  _prev: EventFormState,
  formData: FormData
): Promise<EventFormState> {
  await requireAdmin();
  const parsed = parseEventForm(formData);
  if (!parsed.success) return zodToState(parsed.error);

  if (await slugExists(parsed.data.slug, id)) {
    return { ok: false, fieldErrors: { slug: "Tento slug už existuje, zvolte jiný." } };
  }

  await updateEvent(id, toEventData(parsed.data));
  revalidatePath("/admin");
  revalidatePath(`/admin/akce/${id}`);
  redirect(`/admin/akce/${id}`);
}

export async function deleteEventAction(id: string): Promise<void> {
  await requireAdmin();
  await deleteEvent(id);
  revalidatePath("/admin");
  redirect("/admin");
}

export async function changeStatusAction(
  regId: string,
  newStatus: RegistrationStatus,
  eventId: string
): Promise<void> {
  await requireAdmin();
  await changeStatus(regId, newStatus);
  revalidatePath(`/admin/akce/${eventId}`);
}

export async function updateRegistrationAction(
  regId: string,
  eventId: string,
  data: {
    firstName: string;
    lastName: string;
    email: string;
    aboutYou?: string;
    ageCategory: AgeCategory;
  }
): Promise<void> {
  await requireAdmin();
  await updateRegistration(regId, data);
  revalidatePath(`/admin/akce/${eventId}`);
}

export interface BulkState {
  ok: boolean;
  added?: number;
  errors?: { line: number; message: string }[];
  error?: string;
}

export async function bulkAddAction(
  eventId: string,
  _prev: BulkState,
  formData: FormData
): Promise<BulkState> {
  await requireAdmin();
  const text = String(formData.get("rows") ?? "");
  const { rows, errors } = parseBulkRows(text);
  if (errors.length) {
    return { ok: false, errors, error: "Některé řádky obsahují chyby – opravte je a zkuste znovu." };
  }
  if (rows.length === 0) {
    return { ok: false, error: "Nezadali jste žádné řádky." };
  }
  const { added } = await bulkAddRegistrations(eventId, rows);
  revalidatePath(`/admin/akce/${eventId}`);
  return { ok: true, added };
}

export interface SendEmailState {
  ok: boolean;
  sent?: number;
  error?: string;
}

export async function sendBulkEmailAction(
  eventId: string,
  _prev: SendEmailState,
  formData: FormData
): Promise<SendEmailState> {
  await requireAdmin();
  const event = await getEventById(eventId);
  if (!event) return { ok: false, error: "Akce neexistuje." };

  const audience = String(formData.get("audience") ?? "all"); // "all" | "participants" | "substitutes"
  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const includeCancel = formData.get("includeCancel") === "on";
  if (!subject || !body) {
    return { ok: false, error: "Vyplňte předmět i text e-mailu." };
  }

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://akce.faktaoklimatu.cz";
  const all = await listRegistrationsByEvent(eventId);
  const recipients = all.filter((r) => {
    if (r.status === "cancelled") return false;
    if (audience === "substitutes") return r.status === "substitute";
    if (audience === "participants") return r.status === "participant";
    return true; // all = účastníci i náhradníci
  });

  const bodyWithName = applyEmailTokens(body, event.name);
  let sent = 0;
  for (const r of recipients) {
    const cancelLine = includeCancel
      ? `\n\nNemůžete se zúčastnit? Zrušte prosím svou účast zde: ${baseUrl}/zrusit/${r.cancelToken}`
      : "";
    try {
      await sendEmail({ to: r.email, subject, text: bodyWithName + cancelLine });
      sent++;
    } catch (err) {
      console.error("Hromadný e-mail selhal pro", r.email, err);
    }
  }

  return { ok: true, sent };
}

export async function sendFeedbackEmailAction(
  eventId: string,
  _prev: SendEmailState,
  formData: FormData
): Promise<SendEmailState> {
  await requireAdmin();
  const event = await getEventById(eventId);
  if (!event) return { ok: false, error: "Akce neexistuje." };

  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!subject || !body) return { ok: false, error: "Vyplňte předmět i text e-mailu." };

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://akce.faktaoklimatu.cz";
  const feedbackUrl = `${baseUrl}/zpetna-vazba/${event.slug}`;

  const all = await listRegistrationsByEvent(eventId);
  const recipients = all.filter((r) => r.status === "participant");

  const finalSubject = applyEmailTokens(subject, event.name);
  const finalBody = applyEmailTokens(body, event.name).split(FEEDBACK_LINK_TOKEN).join(feedbackUrl);

  let sent = 0;
  for (const r of recipients) {
    try {
      await sendEmail({ to: r.email, subject: finalSubject, text: finalBody });
      sent++;
    } catch (err) {
      console.error("Dotazník zpětné vazby selhal pro", r.email, err);
    }
  }
  return { ok: true, sent };
}

// --- helpers ---
function zodToState(error: import("zod").ZodError): EventFormState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    fieldErrors[String(issue.path[0])] = issue.message;
  }
  return { ok: false, error: "Zkontrolujte prosím formulář.", fieldErrors };
}
