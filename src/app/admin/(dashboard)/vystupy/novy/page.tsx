import Link from "next/link";
import OutputItemForm from "@/components/admin/OutputItemForm";
import { createOutputItemAction } from "../../actions";
import type { OutputSeriesType } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Nový díl online výstupu – Administrace" };

export default function NewOutputItemPage({
  searchParams,
}: {
  searchParams: { type?: string };
}) {
  const defaultSeriesType = searchParams.type as OutputSeriesType | undefined;

  return (
    <div>
      <Link href="/admin/vystupy" className="text-sm text-accent hover:underline">
        ← Zpět na seznam
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-dark">Nový díl online výstupu</h1>
      <div className="mt-6">
        <OutputItemForm action={createOutputItemAction} defaultSeriesType={defaultSeriesType} />
      </div>
    </div>
  );
}
