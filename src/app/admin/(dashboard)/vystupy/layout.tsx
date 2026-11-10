import { notFound } from "next/navigation";
import { OUTPUT_SERIES_TYPES } from "@/lib/types";

// Projekt bez obsahových výstupů (jen akce) sekci Výstupy nemá.
export default function VystupyLayout({ children }: { children: React.ReactNode }) {
  if (OUTPUT_SERIES_TYPES.length === 0) notFound();
  return <>{children}</>;
}
