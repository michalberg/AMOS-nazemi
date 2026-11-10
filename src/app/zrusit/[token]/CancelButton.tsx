"use client";

import { useState, useTransition } from "react";
import { cancelRegistration } from "./actions";

export default function CancelButton({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const [pending, startTransition] = useTransition();

  if (started) {
    return (
      <p className="rounded-lg bg-surface p-4 text-ink">
        Akce už začala, účast proto už nejde zrušit.
      </p>
    );
  }

  if (done) {
    return (
      <p className="rounded-lg bg-surface p-4 text-ink">
        Vaše účast byla zrušena. Děkujeme, že jste nám dali vědět.
      </p>
    );
  }

  return (
    <button
      onClick={() =>
        startTransition(async () => {
          const res = await cancelRegistration(token);
          if (res.ok) setDone(true);
          else if (res.started) setStarted(true);
        })
      }
      disabled={pending}
      className="rounded-lg bg-red-600 px-5 py-3 font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
    >
      {pending ? "Ruším…" : "Ano, zrušit moji účast"}
    </button>
  );
}
