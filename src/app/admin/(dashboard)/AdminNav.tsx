"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// NaZemi: horní menu administrace zvýrazňuje aktuální sekci (aria-current)
// a odkazy jsou podtržené jako na webu NaZemi. Styly v globals.css (.admin-nav).
interface NavItem {
  href: string;
  label: string;
  // Další cesty, které patří do sekce (např. přílohy ZoR pod Kontrolou ZoR).
  match: (path: string) => boolean;
}

export default function AdminNav({ hasContentOutputs }: { hasContentOutputs: boolean }) {
  const path = usePathname() ?? "";
  const items: NavItem[] = [
    { href: "/admin", label: "Akce", match: (p) => p === "/admin" || p.startsWith("/admin/akce") },
    ...(hasContentOutputs
      ? [{ href: "/admin/vystupy", label: "Online výstupy", match: (p: string) => p.startsWith("/admin/vystupy") }]
      : []),
    { href: "/admin/indikatory", label: "Indikátory", match: (p) => p.startsWith("/admin/indikatory") },
    { href: "/admin/plneni", label: "Plnění", match: (p) => p.startsWith("/admin/plneni") },
    { href: "/admin/sdp", label: "SDP", match: (p) => p.startsWith("/admin/sdp") },
    {
      href: "/admin/kontrola",
      label: "Kontrola ZoR",
      match: (p) => p.startsWith("/admin/kontrola") || p.startsWith("/admin/zor"),
    },
    { href: "/admin/napoveda", label: "Nápověda", match: (p) => p.startsWith("/admin/napoveda") },
  ];

  return (
    <nav aria-label="Administrace" className="admin-nav flex flex-wrap items-center gap-x-5 gap-y-1">
      {items.map((item) => {
        const active = item.match(path);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
