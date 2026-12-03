"use server";

import { fillFreedPlaces } from "@/lib/substitutes";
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
  addRegistrationWithAttendance,
  applyAttendance,
  bulkAddRegistrations,
  changeStatus,
  listRegistrationsByEvent,
  updateRegistration,
} from "@/lib/registrations";
import { parseZoomReport } from "@/lib/zoomReport";
import { sendEmail, sendEmailsSequentially, verifyEmailSetup, isEmailAuthError } from "@/lib/email";
import { applyEmailTokens, FEEDBACK_LINK_TOKEN } from "@/lib/constants";
import {
  createOutputItem,
  deleteOutputItem,
  getOutputItemByUrl,
  updateOutputItem,
} from "@/lib/outputs";
import { fetchOutputMetadata } from "@/lib/outputMetadata";
import { fetchEventMetadata, type ScrapedEventMetadata } from "@/lib/eventMetadata";
import { eventSchema, eventSchemaRefined, outputItemSchema, parseBulkRows } from "@/lib/validation";
import {
  OUTPUT_SERIES_LABELS,
  type AgeCategory,
  type EventType,
  type OutputSeriesType,
  type RegistrationStatus,
} from "@/lib/types";
import { nameKey, slugify } from "@/lib/utils";
import { getOutput, hasMultipleSeriesRuns, needsManualCompletion } from "@/lib/zpp";
import { clearDemoData, demoDataCount, demoDataEnabled, seedDemoData } from "@/lib/demoData";
import { todayIso } from "@/lib/reportingData";
import { saveGoodPractice } from "@/lib/goodPractice";
import { GOOD_PRACTICE_STATUSES, type GoodPracticeStatus } from "@/lib/types";
import {
  addCommunitySnapshot,
  completeSeriesRun,
  deleteCommunitySnapshot,
  reopenSeriesRun,
} from "@/lib/plneni";
import { baseUrl as getBaseUrl } from "@/config/organizace";

export interface EventFormState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

function parseEventForm(formData: FormData) {
  return eventSchemaRefined.safeParse({
    name: formData.get("name"),
    eventType: formData.get("eventType"),
    slug: formData.get("slug"),
    date: formData.get("date"),
    endDate: String(formData.get("endDate") ?? "").trim() || undefined,
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime") || "",
    location: formData.get("location"),
    isOnline: formData.get("isOnline") === "on",
    isOpjak: formData.get("isOpjak") === "on",
    descriptionHtml: String(formData.get("descriptionHtml") ?? ""),
    lecturers: formData.get("lecturers") || undefined,
    moreInfoUrl: formData.get("moreInfoUrl") || "",
    recordingUrl: formData.get("recordingUrl") || "",
    seriesRun: String(formData.get("seriesRun") ?? "").trim() || undefined,
    signedCount: String(formData.get("signedCount") ?? "").trim() || undefined,
    ageTargetGroup: formData.get("ageTargetGroup"),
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
  const output = getOutput(v.eventType);
  return {
    name: v.name,
    eventType: v.eventType as EventType,
    slug: v.slug,
    date: v.date,
    endDate: output?.multiDay ? v.endDate : undefined,
    startTime: v.startTime,
    endTime: v.endTime || undefined,
    location: v.location,
    isOnline: v.isOnline,
    isOpjak: v.isOpjak,
    descriptionHtml: v.descriptionHtml,
    lecturers: v.lecturers || undefined,
    moreInfoUrl: v.moreInfoUrl || undefined,
    recordingUrl: v.recordingUrl || undefined,
    // "Druh a číslo výstupu" se odvozuje z typu akce (config/projekt.ts).
    outputTypeAndNumber: undefined,
    seriesRun:
      output && hasMultipleSeriesRuns(output) ? Math.min(v.seriesRun ?? 1, output.runs) : undefined,
    signedCount: v.signedCount,
    ageTargetGroup: v.ageTargetGroup,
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
    return { ok: false, fieldErrors: { slug: "Tato adresa přihlášky už existuje, zvolte jinou." } };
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
    return { ok: false, fieldErrors: { slug: "Tato adresa přihlášky už existuje, zvolte jinou." } };
  }

  await updateEvent(id, toEventData(parsed.data));
  // Po zvýšení kapacity nebo vypnutí „jen náhradníci“ postoupí čekající náhradníci.
  await fillFreedPlaces(id);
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

export interface OutputItemFormState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  duplicate?: { id: string; title: string; seriesType: OutputSeriesType };
}

function parseOutputItemForm(formData: FormData) {
  return outputItemSchema.safeParse({
    seriesType: formData.get("seriesType"),
    title: formData.get("title"),
    description: formData.get("description"),
    url: formData.get("url"),
    author: formData.get("author"),
    date: formData.get("date"),
    ageTargetGroup: formData.get("ageTargetGroup"),
    reach: formData.get("reach") || undefined,
    durationMinutes: String(formData.get("durationMinutes") ?? "").trim() || undefined,
  });
}

export async function createOutputItemAction(
  _prev: OutputItemFormState,
  formData: FormData
): Promise<OutputItemFormState> {
  await requireAdmin();
  const parsed = parseOutputItemForm(formData);
  if (!parsed.success) return zodToState(parsed.error);

  const existing = await getOutputItemByUrl(parsed.data.url);
  if (existing) {
    return {
      ok: false,
      error: `Tato URL už je evidovaná jako „${existing.title}" (${OUTPUT_SERIES_LABELS[existing.seriesType]}). Uložením přepíšete tento existující záznam novými daty.`,
      duplicate: { id: existing.id, title: existing.title, seriesType: existing.seriesType },
    };
  }

  await createOutputItem(parsed.data);
  revalidatePath("/admin/vystupy");
  revalidatePath("/admin/indikatory");
  redirect("/admin/vystupy");
}

export async function updateOutputItemAction(
  id: string,
  _prev: OutputItemFormState,
  formData: FormData
): Promise<OutputItemFormState> {
  await requireAdmin();
  const parsed = parseOutputItemForm(formData);
  if (!parsed.success) return zodToState(parsed.error);

  await updateOutputItem(id, { ...parsed.data, topic: undefined });
  revalidatePath("/admin/vystupy");
  revalidatePath("/admin/indikatory");
  redirect("/admin/vystupy");
}

export async function deleteOutputItemAction(id: string): Promise<void> {
  await requireAdmin();
  await deleteOutputItem(id);
  revalidatePath("/admin/vystupy");
  revalidatePath("/admin/indikatory");
}

export interface OutputMetadataState {
  ok: boolean;
  error?: string;
  title?: string;
  description?: string;
  author?: string;
  date?: string;
  durationMinutes?: number;
  youtubeViews?: number;
}

export async function fetchOutputMetadataAction(
  url: string,
  seriesType: OutputSeriesType
): Promise<OutputMetadataState> {
  await requireAdmin();
  try {
    const data = await fetchOutputMetadata(url, seriesType);
    // NaZemi: bez této kontroly tlačítko při prázdném výsledku nijak nereagovalo.
    if (!data.title && !data.description && !data.date && !data.author) {
      return { ok: false, error: "Na stránce se nepodařilo najít název, popis ani datum. Vyplňte je ručně." };
    }
    return { ok: true, ...data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Data se nepodařilo načíst.",
    };
  }
}

export interface EventMetadataState extends ScrapedEventMetadata {
  ok: boolean;
  error?: string;
}

// Předvyplnění nové akce ze stránky akce na webu (viz src/lib/eventMetadata.ts).
export async function fetchEventMetadataAction(url: string): Promise<EventMetadataState> {
  await requireAdmin();
  try {
    const data = await fetchEventMetadata(url);
    if (!data.name && !data.date && !data.description) {
      return { ok: false, error: "Na stránce se nepodařilo najít údaje o akci." };
    }
    return { ok: true, ...data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Data se nepodařilo načíst.",
    };
  }
}

export async function changeStatusAction(
  regId: string,
  newStatus: RegistrationStatus,
  eventId: string
): Promise<void> {
  await requireAdmin();
  await changeStatus(regId, newStatus);
  // Místo uvolněné zrušením účasti před akcí dostane první náhradník (u akcí
  // jen pro náhradníky ne). Při ručním přesunu mezi stavy se fronta neřeší.
  if (newStatus === "cancelled") await fillFreedPlaces(eventId);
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
  // Uložením úpravy admin potvrzuje i věkovou kategorii (u lidí z reportu docházky).
  await updateRegistration(regId, { ...data, ageUnverified: false });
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
  skipped?: number;
  failed?: string[];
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

  const baseUrl = getBaseUrl();
  const all = await listRegistrationsByEvent(eventId);
  const withEmail = all.filter((r) => {
    if (audience === "substitutes") return r.status === "substitute";
    if (audience === "participants") return r.status === "participant";
    // all = účastníci i náhradníci (ne zrušení, ne neúčastníci)
    return r.status === "participant" || r.status === "substitute";
  });
  const skipped = withEmail.filter((r) => !r.email.trim()).length;
  const recipients = withEmail.filter((r) => r.email.trim());

  const bodyWithName = applyEmailTokens(body, event.name);
  const messages = recipients.map((r) => {
    const cancelLine = includeCancel
      ? `\n\nNemůžete se zúčastnit? Zrušte prosím svou účast zde: ${baseUrl}/zrusit/${r.cancelToken}`
      : "";
    return { to: r.email, subject, text: bodyWithName + cancelLine };
  });
  const { sent, failed, authError } = await sendEmailsSequentially(messages, "Hromadný e-mail");
  return { ok: true, sent, skipped, failed, error: authError };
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

  const baseUrl = getBaseUrl();
  const feedbackUrl = `${baseUrl}/zpetna-vazba/${event.slug}`;

  const all = await listRegistrationsByEvent(eventId);
  const withEmail = all.filter((r) => r.status === "participant");
  const skipped = withEmail.filter((r) => !r.email.trim()).length;
  const recipients = withEmail.filter((r) => r.email.trim());

  const finalSubject = applyEmailTokens(subject, event.name);
  const finalBody = applyEmailTokens(body, event.name).split(FEEDBACK_LINK_TOKEN).join(feedbackUrl);

  const { sent, failed, authError } = await sendEmailsSequentially(
    recipients.map((r) => ({ to: r.email, subject: finalSubject, text: finalBody })),
    "Dotazník zpětné vazby"
  );
  return { ok: true, sent, skipped, failed, error: authError };
}

// --- Test odesílání e-mailů ---

export interface TestEmailState {
  ok: boolean;
  message?: string;
}

/** Ověří přihlášení k SMTP a pošle zkušební e-mail přihlášenému adminovi. */
export async function sendTestEmailAction(_prev: TestEmailState): Promise<TestEmailState> {
  const user = await requireAdmin();
  try {
    await verifyEmailSetup();
  } catch (err) {
    console.error("Test SMTP přihlášení selhal:", err);
    return {
      ok: false,
      message: isEmailAuthError(err)
        ? "Přihlášení k odesílací schránce selhalo – heslo aplikace (SMTP_PASS) je neplatné nebo zrušené."
        : `Spojení s e-mailovým serverem selhalo: ${(err as Error).message?.split("\n")[0]}`,
    };
  }
  // Zkušební e-mail jde přihlášenému adminovi a dalším adresám z EMAIL_TEST_RECIPIENTS.
  const recipients = Array.from(
    new Set(
      [user.email, ...(process.env.EMAIL_TEST_RECIPIENTS ?? "").split(",")]
        .map((a) => a.trim().toLowerCase())
        .filter(Boolean)
    )
  );
  try {
    await sendEmail({
      to: recipients.join(", "),
      subject: "Zkušební e-mail z přihlašovacího systému",
      text:
        "Tento e-mail potvrzuje, že odesílání z přihlašovacího systému funguje.\n\n" +
        `Odesílatel: ${process.env.SMTP_FROM ?? process.env.SMTP_USER}\n` +
        `Čas: ${new Date().toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })}`,
    });
  } catch (err) {
    console.error("Zkušební e-mail selhal:", err);
    return { ok: false, message: `Přihlášení proběhlo, ale odeslání selhalo: ${(err as Error).message?.split("\n")[0]}` };
  }
  return { ok: true, message: `Přihlášení funguje a zkušební e-mail byl odeslán na ${recipients.join(", ")}.` };
}

// --- Docházka z reportu (Zoom) ---

export type MatchType = "email" | "name" | "none";

export interface AttendanceDecision {
  regId: string;
  firstName: string;
  lastName: string;
  email: string;
  previousStatus: RegistrationStatus;
  minutes: number; // reálná účast (0 = v reportu nenalezen)
  matched: boolean; // nalezen v reportu (e-mailem nebo potvrzeným jménem)
  matchType: MatchType; // jak byl spárován
  zoomName?: string; // jen u shody podle jména – jak se jmenoval v reportu
  zoomEmail?: string; // jen u shody podle jména – pod jakým e-mailem se připojil
  willBe: "participant" | "no-show";
  changed: boolean; // mění se status oproti současnému
}

export interface AttendanceUnmatched {
  name: string;
  email: string;
  minutes: number;
}

export interface AttendancePreview {
  ok: boolean;
  error?: string;
  topic?: string;
  threshold: number;
  countFrom?: string;
  decisions?: AttendanceDecision[];
  unmatched?: AttendanceUnmatched[]; // byli v reportu, ale nejsou mezi registrovanými
  totalInReport?: number;
  willAttend?: number;
  willNoShow?: number;
  changedCount?: number;
  nameMatchCount?: number; // kolik je shod podle jména k potvrzení
  applied?: boolean; // true po skutečném zápisu
  updated?: number;
  addedFromReport?: number; // nové registrace přidané z reportu
}

async function buildAttendancePreview(
  eventId: string,
  formData: FormData
): Promise<{ preview: AttendancePreview; decisions: AttendanceDecision[] }> {
  const file = formData.get("report");
  const threshold = Math.max(0, Number(formData.get("threshold") ?? 30) || 30);
  const countFromRaw = String(formData.get("countFrom") ?? "").trim();
  const countFrom = /^\d{1,2}:\d{2}$/.test(countFromRaw) ? countFromRaw : undefined;

  const event = await getEventById(eventId);
  if (!event) {
    return { preview: { ok: false, error: "Akce neexistuje.", threshold }, decisions: [] };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { preview: { ok: false, error: "Nahrajte prosím CSV report.", threshold }, decisions: [] };
  }

  const csv = await file.text();
  const parsed = parseZoomReport(csv, { countFrom, eventDate: event.date });
  if (!parsed.ok) {
    return { preview: { ok: false, error: parsed.error, threshold, countFrom }, decisions: [] };
  }

  // Shody podle jména, které admin v náhledu zamítl (regId), se neberou.
  let rejected: Set<string> = new Set();
  try {
    const raw = String(formData.get("rejectedNameMatches") ?? "");
    if (raw) rejected = new Set(JSON.parse(raw) as string[]);
  } catch {
    /* ignoruj nevalidní vstup */
  }

  const minutesByEmail = new Map(parsed.attendees.map((a) => [a.email, a]));
  const regs = await listRegistrationsByEvent(eventId);
  const active = regs.filter((r) => r.status !== "cancelled");

  // 1) Párování podle e-mailu.
  const matchedZoomEmails = new Set<string>();
  type Match = { type: MatchType; minutes: number; zoomName?: string; zoomEmail?: string };
  const matchByReg = new Map<string, Match>();
  const unmatchedRegs: typeof active = [];
  for (const r of active) {
    const hit = minutesByEmail.get(r.email.trim().toLowerCase());
    if (hit) {
      matchByReg.set(r.id, { type: "email", minutes: hit.minutes });
      matchedZoomEmails.add(hit.email);
    } else {
      unmatchedRegs.push(r);
    }
  }

  // 2) Fallback podle jména – jen mezi účastníky reportu, kteří se nespárovali
  // e-mailem. Vyžadujeme přesnou shodu množiny tokenů a jednoznačnost (právě
  // jeden volný kandidát), jinak necháváme nespárované.
  const freeByName = new Map<string, typeof parsed.attendees>();
  for (const a of parsed.attendees) {
    if (matchedZoomEmails.has(a.email)) continue;
    const k = nameKey(a.name);
    if (!k) continue;
    const arr = freeByName.get(k);
    if (arr) arr.push(a);
    else freeByName.set(k, [a]);
  }
  for (const r of unmatchedRegs) {
    const k = nameKey(`${r.firstName} ${r.lastName}`);
    const candidates = (freeByName.get(k) ?? []).filter(
      (a) => !matchedZoomEmails.has(a.email)
    );
    if (candidates.length === 1) {
      const a = candidates[0];
      matchedZoomEmails.add(a.email); // spotřebuj kandidáta (1:1)
      matchByReg.set(r.id, {
        type: "name",
        minutes: a.minutes,
        zoomName: a.name,
        zoomEmail: a.email,
      });
    }
  }

  const decisions: AttendanceDecision[] = active.map((r) => {
    let m = matchByReg.get(r.id);
    // Zamítnutou jmennou shodu bereme, jako by se nespárovala.
    if (m?.type === "name" && rejected.has(r.id)) m = undefined;
    const matched = !!m;
    const minutes = m?.minutes ?? 0;
    const willBe: "participant" | "no-show" =
      matched && minutes >= threshold ? "participant" : "no-show";
    return {
      regId: r.id,
      firstName: r.firstName,
      lastName: r.lastName,
      email: r.email,
      previousStatus: r.status,
      minutes,
      matched,
      matchType: m?.type ?? "none",
      zoomName: m?.zoomName,
      zoomEmail: m?.zoomEmail,
      willBe,
      changed: willBe !== r.status,
    };
  });

  // Nespárovaní z reportu = nikým (ani e-mailem, ani potvrzeným jménem) nespotřebovaní.
  const consumed = new Set<string>();
  for (const d of decisions) {
    if (d.matchType === "email") consumed.add(d.email.trim().toLowerCase());
    if (d.matchType === "name" && d.zoomEmail) consumed.add(d.zoomEmail);
  }
  const unmatched: AttendanceUnmatched[] = parsed.attendees
    .filter((a) => !consumed.has(a.email))
    .map((a) => ({ name: a.name, email: a.email, minutes: a.minutes }));

  decisions.sort((a, b) => b.minutes - a.minutes);

  const preview: AttendancePreview = {
    ok: true,
    topic: parsed.topic,
    threshold,
    countFrom,
    decisions,
    unmatched,
    totalInReport: parsed.attendees.length,
    willAttend: decisions.filter((d) => d.willBe === "participant").length,
    willNoShow: decisions.filter((d) => d.willBe === "no-show").length,
    changedCount: decisions.filter((d) => d.changed).length,
    nameMatchCount: decisions.filter((d) => d.matchType === "name").length,
  };
  return { preview, decisions };
}

/** Náhled docházky – nic nezapisuje. */
export async function previewAttendanceAction(
  eventId: string,
  _prev: AttendancePreview,
  formData: FormData
): Promise<AttendancePreview> {
  await requireAdmin();
  const { preview } = await buildAttendancePreview(eventId, formData);
  return preview;
}

/** Potvrzení docházky – zapíše statusy a reálnou délku účasti. */
export async function applyAttendanceAction(
  eventId: string,
  _prev: AttendancePreview,
  formData: FormData
): Promise<AttendancePreview> {
  await requireAdmin();
  const { preview, decisions } = await buildAttendancePreview(eventId, formData);
  if (!preview.ok) return preview;

  // Zapisujeme všem párovaným i nepárovaným registrovaným: status + reálné minuty.
  const { updated } = await applyAttendance(
    decisions.map((d) => ({ regId: d.regId, status: d.willBe, minutes: d.minutes }))
  );

  // Přidáme nespárované z reportu, které admin vybral k přidání.
  let addedFromReport = 0;
  const addUnmatchedRaw = String(formData.get("addUnmatchedEmails") ?? "");
  if (addUnmatchedRaw) {
    try {
      const emailsToAdd: string[] = JSON.parse(addUnmatchedRaw);
      const toAdd = (preview.unmatched ?? [])
        .filter((u) => emailsToAdd.includes(u.email))
        .map((u) => {
          const spaceIdx = u.name.indexOf(" ");
          const firstName = spaceIdx > -1 ? u.name.slice(0, spaceIdx) : u.name;
          const lastName = spaceIdx > -1 ? u.name.slice(spaceIdx + 1) : "";
          const status: "participant" | "no-show" =
            u.minutes >= preview.threshold ? "participant" : "no-show";
          return { firstName, lastName, email: u.email, status, minutes: u.minutes };
        });
      if (toAdd.length > 0) {
        const result = await addRegistrationWithAttendance(eventId, toAdd);
        addedFromReport = result.added;
      }
    } catch {
      /* ignoruj nevalidní vstup */
    }
  }

  revalidatePath(`/admin/akce/${eventId}`);
  revalidatePath("/admin/indikatory");
  return { ...preview, applied: true, updated, addedFromReport };
}

// --- plnění výstupů: uzavření sérií, stav komunity ---

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function revalidateReporting() {
  revalidatePath("/admin/plneni");
  revalidatePath("/admin/indikatory");
  revalidatePath("/admin/sdp");
  revalidatePath("/admin/kontrola");
}

export async function completeSeriesRunAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const output = getOutput(String(formData.get("outputId") ?? ""));
  const run = Number(formData.get("run"));
  const completedDate = String(formData.get("completedDate") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!output || !needsManualCompletion(output)) return;
  if (!Number.isInteger(run) || run < 1 || run > output.runs) return;
  // Datum dokončení nesmí být v budoucnu – série se uzavírá, až skutečně skončí.
  if (!ISO_DATE.test(completedDate) || completedDate > todayIso()) return;
  await completeSeriesRun({ outputId: output.id, run, completedDate, note: note || undefined });
  revalidateReporting();
}

export async function reopenSeriesRunAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const output = getOutput(String(formData.get("outputId") ?? ""));
  const run = Number(formData.get("run"));
  if (!output || !Number.isInteger(run)) return;
  await reopenSeriesRun(output.id, run);
  revalidateReporting();
}

export async function addCommunitySnapshotAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const output = getOutput(String(formData.get("outputId") ?? ""));
  const date = String(formData.get("date") ?? "");
  const count = Number(formData.get("count"));
  const note = String(formData.get("note") ?? "").trim();
  if (!output || output.kind !== "komunita") return;
  if (!ISO_DATE.test(date) || !Number.isInteger(count) || count < 0) return;
  await addCommunitySnapshot({ outputId: output.id, date, count, note: note || undefined });
  revalidateReporting();
}

export async function deleteCommunitySnapshotAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await deleteCommunitySnapshot(id);
  revalidateReporting();
}

// --- sjednocení e-mailu u duplicitní osoby (stránka Kontrola) ---

export async function mergePersonEmailAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return;
  const ids = formData
    .getAll("regId")
    .map((v) => String(v))
    .filter((v) => /^[A-Za-z0-9_-]{1,64}$/.test(v));
  for (const id of ids) {
    await updateRegistration(id, { email });
  }
  revalidatePath("/admin/kontrola");
  revalidatePath("/admin/indikatory");
}

// --- příklady dobré praxe ---

const GOOD_PRACTICE_STATUS_SET = new Set<string>(GOOD_PRACTICE_STATUSES);

export async function saveGoodPracticeAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const output = getOutput(String(formData.get("outputId") ?? ""));
  const status = String(formData.get("status") ?? "");
  if (!output || !GOOD_PRACTICE_STATUS_SET.has(status)) return;

  const text = (name: string) => String(formData.get(name) ?? "").trim() || undefined;
  const url = (name: string) => {
    const v = text(name);
    return v && /^https?:\/\//.test(v) ? v : undefined;
  };
  const zor = (name: string) => {
    const n = Number(text(name));
    return Number.isInteger(n) && n > 0 ? n : undefined;
  };
  const finalDate = text("finalDate");

  await saveGoodPractice(output.id, {
    status: status as GoodPracticeStatus,
    owner: text("owner"),
    authors: text("authors"),
    guarantor: text("guarantor"),
    workDocUrl: url("workDocUrl"),
    publishedUrl: url("publishedUrl"),
    plannedZor: zor("plannedZor"),
    submittedZor: zor("submittedZor"),
    finalDate: finalDate && ISO_DATE.test(finalDate) ? finalDate : undefined,
    roComments: text("roComments"),
    note: text("note"),
  });
  revalidateReporting();
  revalidatePath(`/admin/plneni/pdp/${output.id}`);
  redirect(`/admin/plneni#vystup-${output.id}`);
}

// --- helpers ---
function zodToState(error: import("zod").ZodError): EventFormState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    fieldErrors[String(issue.path[0])] = issue.message;
  }
  return { ok: false, error: "Zkontrolujte prosím formulář.", fieldErrors };
}

// --- testovací data (jen emulátor nebo DEMO_DATA_ENABLED=true) ---

export interface DemoDataState {
  ok: boolean;
  message?: string;
  error?: string;
}

export async function seedDemoDataAction(_prev: DemoDataState): Promise<DemoDataState> {
  await requireAdmin();
  if (!demoDataEnabled()) return { ok: false, error: "Testovací data jsou v této instanci vypnutá." };
  if ((await demoDataCount()) > 0) {
    return { ok: false, error: "Testovací data už v systému jsou. Nejdřív je smažte." };
  }
  const r = await seedDemoData();
  revalidatePath("/admin", "layout");
  return { ok: true, message: `Vytvořeno ${r.events} akcí, ${r.registrations} účastí a ${r.items} dílů.` };
}

export async function clearDemoDataAction(_prev: DemoDataState): Promise<DemoDataState> {
  await requireAdmin();
  if (!demoDataEnabled()) return { ok: false, error: "Testovací data jsou v této instanci vypnutá." };
  const r = await clearDemoData();
  revalidatePath("/admin", "layout");
  return { ok: true, message: `Smazáno ${r.events} akcí (i s účastníky a zpětnou vazbou) a ${r.items} dílů.` };
}
