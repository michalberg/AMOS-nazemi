import type { Metadata } from "next";
import { newsletterEnabled } from "@/lib/ecomail";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import OpjakPublicity from "@/components/OpjakPublicity";
import { ORGANIZATION } from "@/config/organizace";
import { communitySignupOutput } from "@/lib/zpp";
import CommunitySignupForm from "./CommunitySignupForm";

// Veřejná registrace do online komunity projektu (Discord). Specifické pro
// tento projekt – stránka existuje jen u výstupu komunity s communitySignup
// v config/projekt.ts, jinak vrací 404.

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const output = communitySignupOutput();
  return {
    title: output?.communitySignup
      ? `${output.communitySignup.title} – registrace – ${ORGANIZATION.name}`
      : ORGANIZATION.name,
  };
}

export default function CommunitySignupPage() {
  const output = communitySignupOutput();
  const signup = output?.communitySignup;
  if (!output || !signup) notFound();

  return (
    <>
      <Header />
      <main className="mx-auto max-w-2xl px-5 py-10">
        <h1 className="text-3xl font-bold text-accent">{signup.title}</h1>
        <p className="mt-3 text-ink">{signup.intro}</p>
        <div className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          <CommunitySignupForm
            title={signup.title}
            hasInvite={!!signup.inviteUrl}
            newsletter={newsletterEnabled()}
          />
        </div>
        <OpjakPublicity />
      </main>
    </>
  );
}
