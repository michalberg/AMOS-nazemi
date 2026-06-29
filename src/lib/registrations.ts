import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebaseAdmin";
import type { AgeCategory, BulkRow, RegistrationDoc, RegistrationStatus, Utm } from "./types";
import { randomToken } from "./utils";

const EVENTS = "events";
const REGS = "registrations";

function mapReg(id: string, data: FirebaseFirestore.DocumentData): RegistrationDoc {
  return { id, ...(data as Omit<RegistrationDoc, "id">) };
}

export interface NewRegistrationInput {
  eventId: string;
  firstName: string;
  lastName: string;
  email: string;
  aboutYou?: string;
  ageCategory: AgeCategory;
  newsletterConsent: boolean;
  utm?: Utm;
}

export interface CreateRegistrationResult {
  id: string;
  status: "participant" | "substitute"; // při vytvoření nikdy "cancelled"
  cancelToken: string;
}

/**
 * Vytvoří přihlášku v transakci. Status (účastník/náhradník) se určí podle
 * aktuální obsazenosti akce – atomicky, bez race condition při souběhu.
 */
export async function createRegistration(
  input: NewRegistrationInput
): Promise<CreateRegistrationResult> {
  const eventRef = adminDb.collection(EVENTS).doc(input.eventId);
  const regRef = adminDb.collection(REGS).doc();
  const cancelToken = randomToken();

  const status = await adminDb.runTransaction(async (tx) => {
    const eventSnap = await tx.get(eventRef);
    if (!eventSnap.exists) throw new Error("Akce neexistuje.");
    const event = eventSnap.data()!;
    const participantCount: number = event.participantCount ?? 0;
    const capacity: number = event.capacity ?? 0;
    const substitutesOnly: boolean = event.substitutesOnly ?? false;

    const resolvedStatus: "participant" | "substitute" =
      !substitutesOnly && participantCount < capacity ? "participant" : "substitute";

    const reg: Omit<RegistrationDoc, "id"> = {
      eventId: input.eventId,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      aboutYou: input.aboutYou ?? "",
      ageCategory: input.ageCategory,
      newsletterConsent: input.newsletterConsent,
      status: resolvedStatus,
      utm: input.utm ?? {},
      cancelToken,
      ecomailSynced: false,
      createdAt: Date.now(),
    };

    tx.set(regRef, reg);
    if (resolvedStatus === "participant") {
      tx.update(eventRef, { participantCount: FieldValue.increment(1) });
    }
    return resolvedStatus;
  });

  return { id: regRef.id, status, cancelToken };
}

export async function listRegistrationsByEvent(
  eventId: string
): Promise<RegistrationDoc[]> {
  const snap = await adminDb
    .collection(REGS)
    .where("eventId", "==", eventId)
    .get();
  const rows = snap.docs.map((d) => mapReg(d.id, d.data()));
  // řazení dle času registrace (vzestupně) – v paměti, ať není potřeba composite index
  return rows.sort((a, b) => a.createdAt - b.createdAt);
}

export async function listAllRegistrations(): Promise<RegistrationDoc[]> {
  const snap = await adminDb.collection(REGS).get();
  return snap.docs
    .map((d) => mapReg(d.id, d.data()))
    .sort((a, b) => a.createdAt - b.createdAt);
}

export async function getRegistrationByToken(
  token: string
): Promise<RegistrationDoc | null> {
  const snap = await adminDb
    .collection(REGS)
    .where("cancelToken", "==", token)
    .limit(1)
    .get();
  if (snap.empty) return null;
  return mapReg(snap.docs[0].id, snap.docs[0].data());
}

export async function updateRegistration(
  id: string,
  data: Partial<Omit<RegistrationDoc, "id" | "eventId" | "createdAt" | "cancelToken">>
): Promise<void> {
  await adminDb.collection(REGS).doc(id).update(data);
}

export async function markEcomailSynced(id: string): Promise<void> {
  await adminDb.collection(REGS).doc(id).update({ ecomailSynced: true });
}

/**
 * Změní status přihlášky a konzistentně upraví participantCount akce v transakci.
 */
export async function changeStatus(
  regId: string,
  newStatus: RegistrationStatus
): Promise<void> {
  const regRef = adminDb.collection(REGS).doc(regId);
  await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(regRef);
    if (!snap.exists) throw new Error("Přihláška neexistuje.");
    const reg = snap.data() as Omit<RegistrationDoc, "id">;
    const oldStatus = reg.status;
    if (oldStatus === newStatus) return;

    const eventRef = adminDb.collection(EVENTS).doc(reg.eventId);
    const wasParticipant = oldStatus === "participant";
    const willBeParticipant = newStatus === "participant";
    if (wasParticipant && !willBeParticipant) {
      tx.update(eventRef, { participantCount: FieldValue.increment(-1) });
    } else if (!wasParticipant && willBeParticipant) {
      tx.update(eventRef, { participantCount: FieldValue.increment(1) });
    }
    tx.update(regRef, { status: newStatus });
  });
}

/**
 * Hromadně zapíše docházku z reportu: nastaví status (participant / no-show)
 * a reálnou délku účasti, a konzistentně dopočítá participantCount akce.
 * Jednotlivé přihlášky se aktualizují v transakci kvůli korektnímu čítači.
 */
export async function applyAttendance(
  updates: { regId: string; status: RegistrationStatus; minutes: number }[]
): Promise<{ updated: number }> {
  let updated = 0;
  for (const u of updates) {
    const regRef = adminDb.collection(REGS).doc(u.regId);
    await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(regRef);
      if (!snap.exists) return;
      const reg = snap.data() as Omit<RegistrationDoc, "id">;
      const eventRef = adminDb.collection(EVENTS).doc(reg.eventId);
      const wasParticipant = reg.status === "participant";
      const willBeParticipant = u.status === "participant";
      if (wasParticipant && !willBeParticipant) {
        tx.update(eventRef, { participantCount: FieldValue.increment(-1) });
      } else if (!wasParticipant && willBeParticipant) {
        tx.update(eventRef, { participantCount: FieldValue.increment(1) });
      }
      tx.update(regRef, { status: u.status, attendedMinutes: u.minutes });
    });
    updated++;
  }
  return { updated };
}

/**
 * Přidá nové registrace z Zoom reportu s explicitním statusem a reálnou délkou účasti.
 * Nerespektuje kapacitu – určeno pro přidání lidí, kteří se zúčastnili, ale nebyli registrováni.
 */
export async function addRegistrationWithAttendance(
  eventId: string,
  rows: {
    firstName: string;
    lastName: string;
    email: string;
    status: "participant" | "no-show";
    minutes: number;
  }[]
): Promise<{ added: number }> {
  let added = 0;
  for (const row of rows) {
    const eventRef = adminDb.collection(EVENTS).doc(eventId);
    const regRef = adminDb.collection(REGS).doc();
    const cancelToken = randomToken();
    await adminDb.runTransaction(async (tx) => {
      const reg: Omit<RegistrationDoc, "id"> = {
        eventId,
        firstName: row.firstName,
        lastName: row.lastName,
        email: row.email,
        aboutYou: "",
        ageCategory: 2,
        newsletterConsent: false,
        status: row.status,
        utm: { source: "zoom-import" },
        cancelToken,
        ecomailSynced: false,
        attendedMinutes: row.minutes,
        createdAt: Date.now(),
      };
      tx.set(regRef, reg);
      if (row.status === "participant") {
        tx.update(eventRef, { participantCount: FieldValue.increment(1) });
      }
    });
    added++;
  }
  return { added };
}

/** Hromadné vložení účastníků (z adminu). Vytvoří je se statusem dle kapacity. */
export async function bulkAddRegistrations(
  eventId: string,
  rows: BulkRow[]
): Promise<{ added: number }> {
  let added = 0;
  for (const row of rows) {
    await createRegistration({
      eventId,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      ageCategory: row.ageCategory,
      newsletterConsent: false,
      utm: { source: "admin-import" },
    });
    added++;
  }
  return { added };
}
