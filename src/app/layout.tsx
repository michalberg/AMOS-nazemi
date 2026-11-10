import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ORGANIZATION } from "@/config/organizace";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: ORGANIZATION.texts.siteTitle,
  description: ORGANIZATION.texts.siteDescription,
  // Ikona webu z konfigurace (logo organizace v public/).
  icons: { icon: ORGANIZATION.logoIcon.src },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="cs" className={inter.className}>
      <body>{children}</body>
    </html>
  );
}
