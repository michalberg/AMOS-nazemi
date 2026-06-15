import { notFound } from "next/navigation";
import { getEventById } from "@/lib/events";
import { listRegistrationsByEvent } from "@/lib/registrations";
import { formatDateTimePlace } from "@/lib/utils";
import {
  ATTENDANCE_GDPR_TEXT,
  PROJECT_NAME,
  PROJECT_REG_NUMBER,
  PUBLICITY_IMAGE_URL,
} from "@/lib/constants";
import type { AgeCategory } from "@/lib/types";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";

// Cílový počet řádků na listině – doplníme prázdné, aby jich bylo vždy aspoň tolik.
const MIN_ROWS = 10;

function AgeCell({ category }: { category?: AgeCategory }) {
  const opts: [AgeCategory, string][] = [
    [1, "15–29 let"],
    [2, "30–64 let"],
    [3, "65 a více let"],
  ];
  return (
    <div className="age">
      {opts.map(([val, label]) => (
        <div key={val}>
          {category === val ? "☒" : "☐"} {label}
        </div>
      ))}
    </div>
  );
}

export default async function AttendanceSheetPage({
  params,
}: {
  params: { id: string };
}) {
  const event = await getEventById(params.id);
  if (!event) notFound();

  const regs = await listRegistrationsByEvent(params.id);
  const participants = regs.filter((r) => r.status === "participant");
  const blankRows = Math.max(0, MIN_ROWS - participants.length);

  const metaRows: [string, string][] = [
    ["Název projektu:", PROJECT_NAME],
    ["Registrační číslo:", PROJECT_REG_NUMBER],
    ["Druh a číslo výstupu:", event.outputTypeAndNumber ?? ""],
    ["Datum, čas a místo konání:", formatDateTimePlace(event)],
    ["Jméno lektora:", event.lecturers ?? ""],
  ];

  return (
    <>
      {/* Kompaktní layout, ať se hlavička + patička + 10 řádků vejdou na jednu A4.
          Při tisku se schová admin navigace i ovládací prvky. */}
      <style>{`
        @media print {
          header, .no-print { display: none !important; }
          main { max-width: none !important; padding: 0 !important; }
          @page { size: A4; margin: 10mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        .sheet { font-size: 9.5px; line-height: 1.25; color: #000; }
        .sheet table { border-collapse: collapse; width: 100%; }
        .sheet th, .sheet td { border: 1px solid #333; padding: 2px 5px; vertical-align: top; }
        .sheet thead th { background: #D6E4F0; text-align: left; }
        .sheet .meta th { background: #D6E4F0; width: 30%; text-align: left; font-weight: 700; }
        .sheet .meta td, .sheet .meta th { padding: 2px 5px; }
        .sheet .rows td { height: 30px; }
        .sheet .age { font-size: 8.5px; line-height: 1.2; }
      `}</style>

      <div className="no-print mb-4 flex items-center justify-between">
        <a href={`/admin/akce/${event.id}`} className="text-sm text-accent hover:underline">
          ← Zpět na akci
        </a>
        <PrintButton />
      </div>

      <div className="sheet mx-auto max-w-[800px] bg-white p-3">
        <h1 className="mb-3 text-center text-[15px] font-bold">
          Prezenční listina — {event.name}
        </h1>

        <table className="meta mb-3">
          <tbody>
            {metaRows.map(([label, value]) => (
              <tr key={label}>
                <th>{label}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table>
          <thead>
            <tr>
              <th style={{ width: "36%" }}>
                Jméno a příjmení *<br />
                (HŮLKOVÝM PÍSMEM)
              </th>
              <th style={{ width: "22%" }}>Věk (ZAŠKRTNĚTE)</th>
              <th style={{ width: "42%" }}>Podpis</th>
            </tr>
          </thead>
          <tbody className="rows">
            {participants.map((p) => (
              <tr key={p.id}>
                <td>{`${p.firstName} ${p.lastName}`.toUpperCase()}</td>
                <td>
                  <AgeCell category={p.ageCategory} />
                </td>
                <td>&nbsp;</td>
              </tr>
            ))}
            {Array.from({ length: blankRows }).map((_, i) => (
              <tr key={`blank-${i}`}>
                <td>&nbsp;</td>
                <td>
                  <AgeCell />
                </td>
                <td>&nbsp;</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-2 text-[8px] italic leading-relaxed">* {ATTENDANCE_GDPR_TEXT}</p>

        <div className="mt-2 bg-[#D6E4F0] px-2 py-1 font-bold">Potvrzení uvedených údajů</div>
        <div className="mt-2 flex justify-between">
          <span>Datum: ……………………………………</span>
          <span>Podpis lektora: ………………………………………………………………….</span>
        </div>

        <div className="mt-3 flex items-center justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PUBLICITY_IMAGE_URL} alt="Spolufinancováno Evropskou unií" style={{ height: "32px" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-fakta.png" alt="Fakta o klimatu" style={{ height: "26px" }} />
        </div>
      </div>
    </>
  );
}
