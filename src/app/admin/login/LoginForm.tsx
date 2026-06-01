"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebaseClient";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setError(null);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Přihlášení se nezdařilo.");
        await auth.signOut();
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Přihlášení se nezdařilo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      ) : null}
      <button
        onClick={handleLogin}
        disabled={loading}
        className="w-full rounded-lg bg-accent px-5 py-3 font-bold text-white transition hover:bg-accent/90 disabled:opacity-60"
      >
        {loading ? "Přihlašuji…" : "Přihlásit se přes Google"}
      </button>
    </div>
  );
}
