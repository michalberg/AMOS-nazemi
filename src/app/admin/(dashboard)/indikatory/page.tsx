import { getIndicators } from "@/lib/indicators";

export const dynamic = "force-dynamic";

export const metadata = { title: "Indikátory – Administrace" };

export default async function IndicatorsPage() {
  const { people, totalRecords, uniqueCount } = await getIndicators();

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-dark">Indikátory</h1>
        <a
          href="/admin/indikatory/csv"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
        >
          Stáhnout CSV
        </a>
      </div>

      <div className="mt-4 flex flex-wrap gap-4">
        <div className="rounded-xl bg-white px-5 py-3 shadow-sm">
          <div className="text-2xl font-bold text-dark">{totalRecords}</div>
          <div className="text-xs text-muted">účastí celkem (napříč akcemi)</div>
        </div>
        <div className="rounded-xl bg-white px-5 py-3 shadow-sm">
          <div className="text-2xl font-bold text-accent">{uniqueCount}</div>
          <div className="text-xs text-muted">unikátních účastníků (dle e-mailu)</div>
        </div>
      </div>

      {people.length === 0 ? (
        <p className="mt-6 rounded-lg bg-white p-6 text-muted">Zatím žádné přihlášky.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Jméno</th>
                <th className="px-4 py-3 font-medium">Příjmení</th>
                <th className="px-4 py-3 font-medium">E-mail</th>
                <th className="px-4 py-3 font-medium">Akce</th>
                <th className="px-4 py-3 font-medium">Počet akcí</th>
              </tr>
            </thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.email} className="border-b border-black/5 align-top last:border-0">
                  <td className="px-4 py-2">{p.firstName}</td>
                  <td className="px-4 py-2">{p.lastName}</td>
                  <td className="px-4 py-2">{p.email}</td>
                  <td className="px-4 py-2">
                    <ul className="list-disc pl-4">
                      {p.events.map((e, i) => (
                        <li key={i}>{e}</li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-4 py-2 font-bold text-dark">{p.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
