"use server";

import { getRegistrationByToken, changeStatus } from "@/lib/registrations";
import { getEventById } from "@/lib/events";
import { notifySlack, slackEscape } from "@/lib/slack";
import { fillFreedPlaces } from "@/lib/substitutes";
import { hasEventStarted } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/types";

export async function cancelRegistration(token: string): Promise<{ ok: boolean; started?: boolean }> {
  const reg = await getRegistrationByToken(token);
  if (!reg) return { ok: false };

  // už zrušeno → neopakovat notifikaci
  if (reg.status === "cancelled") return { ok: true };

  const event = await getEventById(reg.eventId);
  if (!event) return { ok: false };
  // Po začátku akce už odhlášení nejde – smazalo by doloženou účast
  // (docházku ze Zoomu, prezenční listinu) z indikátorů a příloh ZoR.
  if (hasEventStarted(event)) return { ok: false, started: true };

  const wasParticipant = reg.status === "participant";
  await changeStatus(reg.id, "cancelled");

  await notifySlack(
    `:x: Odhlášení z akce *${slackEscape(event.name)}*\n` +
      `${slackEscape(`${reg.firstName} ${reg.lastName}`)} – ${slackEscape(reg.email)}\n` +
      `Předchozí status: ${STATUS_LABELS[reg.status]}`
  );
  if (wasParticipant) await fillFreedPlaces(event.id);

  return { ok: true };
}
