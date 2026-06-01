import Link from "next/link";
import { notFound } from "next/navigation";
import EventForm from "@/components/admin/EventForm";
import { getEventById } from "@/lib/events";
import { updateEventAction } from "../../../actions";

export const dynamic = "force-dynamic";

export default async function EditEventPage({
  params,
}: {
  params: { id: string };
}) {
  const event = await getEventById(params.id);
  if (!event) notFound();

  const action = updateEventAction.bind(null, params.id);

  return (
    <div>
      <Link href={`/admin/akce/${params.id}`} className="text-sm text-accent hover:underline">
        ← Zpět na detail akce
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-dark">Upravit akci</h1>
      <div className="mt-6">
        <EventForm action={action} event={event} />
      </div>
    </div>
  );
}
