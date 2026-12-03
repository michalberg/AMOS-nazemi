import Link from "next/link";
import { listOutputItems } from "@/lib/outputs";
import {
  OUTPUT_SERIES_CODES,
  OUTPUT_SERIES_LABELS,
  OUTPUT_SERIES_TYPES,
  OUTPUT_SERIES_TARGETS,
  type OutputSeriesType,
} from "@/lib/types";
import { progressColor } from "@/lib/utils";
import OutputItemsTable from "./OutputItemsTable";
import { PROJECT_HAS_MEDIA } from "@/lib/zpp";

export const dynamic = "force-dynamic";

export const metadata = { title: "Výstupy – Administrace" };

export default async function OutputsPage() {
  const items = await listOutputItems();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-dark">Online výstupy</h1>
          <p className="mt-1 text-sm text-muted">
            Online výstupy ze ZPP, které nemají účastníky (
            {OUTPUT_SERIES_TYPES.map((t) => OUTPUT_SERIES_LABELS[t]).join(", ")}). Každý kus
            zadejte jako jeden díl s odkazem, datem a dosahem. Tlačítko „Načíst data“ u dílu zkusí
            údaje načíst z odkazu
            {PROJECT_HAS_MEDIA ? ", u videí z YouTube i délku a počet zhlédnutí" : ""}.
          </p>
        </div>
        <Link
          href="/admin/vystupy/novy"
          className="rounded-lg bg-accent px-4 py-2 font-bold text-white hover:bg-accent/90"
        >
          + Nový díl
        </Link>
      </div>

      {(Object.keys(OUTPUT_SERIES_LABELS) as OutputSeriesType[]).map((type) => {
        const seriesItems = items.filter((i) => i.seriesType === type);
        const target = OUTPUT_SERIES_TARGETS[type];
        const count = seriesItems.length;
        const pct = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;

        return (
          <section key={type} className="rounded-xl bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-bold text-dark">
                {OUTPUT_SERIES_LABELS[type]}{" "}
                <span className="font-normal text-muted">({OUTPUT_SERIES_CODES[type]})</span>
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted">
                  <strong className={count >= target ? "text-green-600" : "text-dark"}>
                    {count}
                  </strong>
                  /{target} dílů ({pct} %)
                </span>
                <Link
                  href={`/admin/vystupy/novy?type=${type}`}
                  className="rounded-lg bg-accent px-3 py-1.5 text-sm font-bold text-white hover:bg-accent/90"
                >
                  + Přidat díl
                </Link>
              </div>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-black/10">
              <div
                className={`h-2 rounded-full transition-all ${progressColor(pct)}`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="mt-4 overflow-hidden rounded-lg border border-black/10">
              <OutputItemsTable items={seriesItems} />
            </div>
          </section>
        );
      })}
    </div>
  );
}
