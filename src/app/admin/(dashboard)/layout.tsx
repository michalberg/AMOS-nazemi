import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { OUTPUT_SERIES_TYPES } from "@/lib/types";
import LogoutButton from "./LogoutButton";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();
  // Sekce Výstupy jen u projektů, které mají obsahové výstupy (díly bez účastníků).
  const hasContentOutputs = OUTPUT_SERIES_TYPES.length > 0;

  return (
    <div className="min-h-screen">
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link href="/admin" className="font-bold text-dark">
            Administrace akcí
          </Link>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <Link href="/admin" className="text-accent hover:underline">
              Akce
            </Link>
            {hasContentOutputs ? (
              <Link href="/admin/vystupy" className="text-accent hover:underline">
                Výstupy
              </Link>
            ) : null}
            <Link href="/admin/indikatory" className="text-accent hover:underline">
              Indikátory
            </Link>
            <Link href="/admin/plneni" className="text-accent hover:underline">
              Plnění
            </Link>
            <Link href="/admin/sdp" className="text-accent hover:underline">
              SDP
            </Link>
            <Link href="/admin/kontrola" className="text-accent hover:underline">
              Kontrola ZoR
            </Link>
            <span className="text-muted">{user.email}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
    </div>
  );
}
