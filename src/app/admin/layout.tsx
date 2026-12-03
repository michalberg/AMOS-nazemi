import type { Metadata } from "next";

// NaZemi: administrace má inverzní favicon, aby se v prohlížeči odlišila
// od veřejných stránek.
export const metadata: Metadata = {
  icons: { icon: "/logo-icon-nazemi-admin.svg" },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
