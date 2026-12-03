import Link from "next/link";
import { notFound } from "next/navigation";
import OutputItemForm from "@/components/admin/OutputItemForm";
import { getOutputItemById } from "@/lib/outputs";
import { updateOutputItemAction } from "../../../actions";

export const dynamic = "force-dynamic";

export const metadata = { title: "Upravit díl online výstupu – Administrace" };

export default async function EditOutputItemPage({
  params,
}: {
  params: { id: string };
}) {
  const item = await getOutputItemById(params.id);
  if (!item) notFound();

  const action = updateOutputItemAction.bind(null, params.id);

  return (
    <div>
      <Link href="/admin/vystupy" className="text-sm text-accent hover:underline">
        ← Zpět na seznam
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-dark">Upravit díl online výstupu</h1>
      <div className="mt-6">
        <OutputItemForm action={action} item={item} />
      </div>
    </div>
  );
}
