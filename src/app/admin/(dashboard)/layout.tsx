import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { OUTPUT_SERIES_TYPES } from "@/lib/types";
import AdminNav from "./AdminNav";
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
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-3">
          <Link href="/admin" className="shrink-0 font-bold text-dark">
            AMOS – administrace OPJAK
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-sm">
            <AdminNav hasContentOutputs={hasContentOutputs} />
            <span className="border-l-2 border-dark pl-4 text-muted">{user.email}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
    </div>
  );
}
