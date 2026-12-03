"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deleteOutputItemAction } from "../actions";
import type { OutputItemDoc } from "@/lib/types";
import { checkDuration, formatDurationRange, getOutput } from "@/lib/zpp";
import { formatCzechDate } from "@/components/admin/PeriodForm";

export default function OutputItemsTable({ items }: { items: OutputItemDoc[] }) {
  if (items.length === 0) {
    return <p className="px-4 py-4 text-sm text-muted">Zatím žádné díly.</p>;
  }
  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b border-black/10 text-muted">
        <tr>
          <th className="px-4 py-2 font-medium">Datum</th>
          <th className="px-4 py-2 font-medium">Název</th>
          <th className="px-4 py-2 font-medium">Autor</th>
          <th className="px-4 py-2 font-medium">Odkaz</th>
          <th className="px-4 py-2 font-medium">Délka</th>
          <th className="px-4 py-2 font-medium">Dosah / interakce (RgŠ30)</th>
          <th className="px-4 py-2 font-medium">Akce</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <Row key={item.id} item={item} />
        ))}
      </tbody>
    </table>
  );
}

function Row({ item }: { item: OutputItemDoc }) {
  const [pending, startTransition] = useTransition();

  function remove() {
    if (!window.confirm(`Opravdu smazat díl „${item.title}"?`)) return;
    startTransition(async () => {
      await deleteOutputItemAction(item.id);
    });
  }

  return (
    <tr className="border-b border-black/5 last:border-0">
      <td className="whitespace-nowrap px-4 py-2 align-top">{formatCzechDate(item.date)}</td>
      <td className="px-4 py-2 align-top">
        {item.title}
        {item.description ? (
          <p className="mt-0.5 text-xs text-muted">{truncate(item.description, 300)}</p>
        ) : null}
      </td>
      <td className="px-4 py-2 align-top">{item.author}</td>
      <td className="px-4 py-2 align-top">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline"
        >
          odkaz →
        </a>
      </td>
      <DurationCell item={item} />
      <td className="px-4 py-2 align-top">
        {item.reach && item.reach.length > 0 ? (
          <ul className="space-y-0.5">
            {item.reach.map((r, i) => (
              <li key={i}>
                {r.platform}: <strong>{r.count}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-red-600">chybí data</span>
        )}
      </td>
      <td className="px-4 py-2 align-top">
        <div className="flex flex-wrap gap-2 text-xs">
          <Link href={`/admin/vystupy/${item.id}/edit`} className="text-accent hover:underline">
            Upravit
          </Link>
          <button
            onClick={remove}
            disabled={pending}
            className="text-red-600 hover:underline disabled:opacity-60"
          >
            {pending ? "Mažu…" : "Smazat"}
          </button>
        </div>
      </td>
    </tr>
  );
}

// Délka dílu vs. rozsah dle ZPP (jen u výstupů, kde ZPP rozsah stanoví).
function DurationCell({ item }: { item: OutputItemDoc }) {
  const output = getOutput(item.seriesType);
  if (!output?.durationMinutes) return <td className="px-4 py-2 align-top text-muted">–</td>;
  if (!item.durationMinutes) {
    return (
      <td className="px-4 py-2 align-top">
        <span className="text-red-600">chybí</span>
      </td>
    );
  }
  const ok = checkDuration(output, item.durationMinutes) === "ok";
  return (
    <td className="px-4 py-2 align-top whitespace-nowrap">
      <span className={ok ? "" : "font-bold text-red-600"}>{item.durationMinutes} min</span>
      {!ok ? (
        <span className="block text-xs text-red-600">ZPP: {formatDurationRange(output)}</span>
      ) : null}
    </td>
  );
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
