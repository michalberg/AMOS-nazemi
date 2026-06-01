"use client";

import { useTransition } from "react";
import { deleteEventAction } from "../../actions";

export default function DeleteEventButton({
  eventId,
  eventName,
}: {
  eventId: string;
  eventName: string;
}) {
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    if (
      !window.confirm(
        `Opravdu smazat akci „${eventName}"? Smažou se i metadata akce. Tento krok je nevratný.`
      )
    )
      return;
    startTransition(async () => {
      await deleteEventAction(eventId);
    });
  }

  return (
    <button
      onClick={handleDelete}
      disabled={pending}
      className="text-sm text-red-600 hover:underline disabled:opacity-60"
    >
      {pending ? "Mažu…" : "Smazat akci"}
    </button>
  );
}
