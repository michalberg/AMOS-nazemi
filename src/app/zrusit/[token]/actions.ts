"use server";

import { getRegistrationByToken, changeStatus } from "@/lib/registrations";
import { getEventById } from "@/lib/events";
import { notifySlack } from "@/lib/slack";
import { STATUS_LABELS } from "@/lib/types";

export async function cancelRegistration(token: string): Promise<{ ok: boolean }> {
  const reg = await getRegistrationByToken(token);
  if (!reg) return { ok: false };

  // už zrušeno → neopakovat notifikaci
  if (reg.status === "cancelled") return { ok: true };

  const wasParticipant = reg.status === "participant";
  await changeStatus(reg.id, "cancelled");

  const event = await getEventById(reg.eventId);
  await notifySlack(
    `:x: Odhlášení z akce *${event?.name ?? reg.eventId}*\n` +
      `${reg.firstName} ${reg.lastName} – ${reg.email}\n` +
      `Předchozí status: ${STATUS_LABELS[reg.status]}` +
      (wasParticipant ? " · uvolnilo se místo pro náhradníka" : "")
  );

  return { ok: true };
}
