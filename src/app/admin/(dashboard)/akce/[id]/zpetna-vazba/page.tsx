import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventById } from "@/lib/events";
import { listFeedbackByEvent, summarizeFeedback } from "@/lib/feedback";
import { FEEDBACK_SCALE_QUESTIONS, FEEDBACK_TEXT_QUESTIONS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function FeedbackResultsPage({
  params,
}: {
  params: { id: string };
}) {
  const event = await getEventById(params.id);
  if (!event) notFound();

  const items = await listFeedbackByEvent(params.id);
  const summary = summarizeFeedback(items);
  const byKey = Object.fromEntries(summary.map((s) => [s.key, s]));

  return (
    <div className="space-y-8">
      <div>
        <Link href={`/admin/akce/${event.id}`} className="text-sm text-accent hover:underline">
          ← Zpět na detail akce
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-dark">Zpětná vazba</h1>
        <p className="mt-1 text-muted">
          {event.name} · {items.length}{" "}
          {items.length === 1 ? "odpověď" : items.length >= 2 && items.length <= 4 ? "odpovědi" : "odpovědí"}
        </p>
        <p className="mt-1 text-sm">
          Formulář zpětné vazby:{" "}
          <Link
            href={`/zpetna-vazba/${event.slug}`}
            target="_blank"
            className="text-accent hover:underline"
          >
            /zpetna-vazba/{event.slug}
          </Link>
        </p>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg bg-white p-6 text-muted">Zatím žádné odpovědi.</p>
      ) : (
        <>
          {/* Souhrn škálových otázek */}
          <section className="space-y-4">
            <h2 className="font-bold text-dark">Souhrn (škála 1–5)</h2>
            {FEEDBACK_SCALE_QUESTIONS.map((q, i) => {
              const s = byKey[q.key];
              const maxCount = Math.max(1, ...Object.values(s.distribution));
              return (
                <div key={q.key} className="rounded-xl bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-medium text-ink">
                      {i + 1}. {q.text}
                    </p>
                    <div className="shrink-0 text-right">
                      <div className="text-2xl font-bold text-accent">
                        {s.average.toFixed(2)}
                      </div>
                      <div className="text-xs text-muted">průměr</div>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1">
                    {[5, 4, 3, 2, 1].map((n) => {
                      const c = s.distribution[n as 1 | 2 | 3 | 4 | 5];
                      return (
                        <div key={n} className="flex items-center gap-2 text-xs">
                          <span className="w-4 text-muted">{n}</span>
                          <div className="h-3 flex-1 overflow-hidden rounded-full bg-black/10">
                            <div
                              className="h-full rounded-full bg-accent"
                              style={{ width: `${(c / maxCount) * 100}%` }}
                            />
                          </div>
                          <span className="w-6 text-right text-muted">{c}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-1 flex justify-between text-xs text-muted">
                    <span>1 = {q.low}</span>
                    <span>5 = {q.high}</span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Jednotlivé odpovědi */}
          <section>
            <h2 className="mb-3 font-bold text-dark">Jednotlivé odpovědi</h2>
            <div className="space-y-4">
              {items.map((it) => (
                <div key={it.id} className="rounded-xl bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                    {FEEDBACK_SCALE_QUESTIONS.map((q, i) => (
                      <span key={q.key}>
                        <span className="text-muted">{i + 1}.</span>{" "}
                        <span className="font-bold text-dark">
                          {(it as unknown as Record<string, number>)[q.key]}
                        </span>
                      </span>
                    ))}
                    <span className="text-xs text-muted">
                      {new Date(it.createdAt).toLocaleString("cs-CZ")}
                    </span>
                  </div>
                  {FEEDBACK_TEXT_QUESTIONS.map((q, i) => {
                    const val = (it as unknown as Record<string, string>)[q.key];
                    if (!val) return null;
                    return (
                      <p key={q.key} className="mt-2 text-sm">
                        <span className="font-medium text-muted">
                          {FEEDBACK_SCALE_QUESTIONS.length + i + 1}. {q.text}
                        </span>
                        <br />
                        {val}
                      </p>
                    );
                  })}
                  {it.email ? (
                    <p className="mt-2 text-xs text-muted">
                      Kontakt: {it.email}
                      {it.newsletterConsent ? " · souhlas s newsletterem" : ""}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
