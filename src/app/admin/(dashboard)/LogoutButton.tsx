"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebaseClient";

export default function LogoutButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function logout() {
    startTransition(async () => {
      await fetch("/api/auth/session", { method: "DELETE" });
      await signOut(auth).catch(() => {});
      router.replace("/admin/login");
      router.refresh();
    });
  }

  return (
    <button
      onClick={logout}
      disabled={pending}
      className="text-muted hover:text-ink hover:underline disabled:opacity-60"
    >
      Odhlásit
    </button>
  );
}
