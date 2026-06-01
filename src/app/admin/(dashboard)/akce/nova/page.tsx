import Link from "next/link";
import EventForm from "@/components/admin/EventForm";
import { createEventAction } from "../../actions";

export const dynamic = "force-dynamic";

export const metadata = { title: "Nová akce – Administrace" };

export default function NewEventPage() {
  return (
    <div>
      <Link href="/admin" className="text-sm text-accent hover:underline">
        ← Zpět na seznam
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-dark">Nová akce</h1>
      <div className="mt-6">
        <EventForm action={createEventAction} />
      </div>
    </div>
  );
}
