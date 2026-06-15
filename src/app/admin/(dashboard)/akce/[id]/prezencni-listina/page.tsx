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

const BLANK_ROWS = 5;

function AgeCell({ category }: { category?: AgeCategory }) {
  const opts: [AgeCategory, string][] = [
    [1, "15–29 let"],
    [2, "30–64 let"],
    [3, "65 a více let"],
  ];
  return (
    <div className="space-y-0.5">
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

  const metaRows: [string, string][] = [
    ["Název projektu:", PROJECT_NAME],
    ["Registrační číslo:", PROJECT_REG_NUMBER],
    ["Druh a číslo výstupu:", event.outputTypeAndNumber ?? ""],
    ["Datum, čas a místo konání:", formatDateTimePlace(event)],
    ["Jméno lektora:", event.lecturers ?? ""],
  ];

  return (
    <>
      {/* Při tisku schovat admin navigaci a ovládací prvky, vytisknout jen listinu. */}
      <style>{`
        @media print {
          header, .no-print { display: none !important; }
          main { max-width: none !important; padding: 0 !important; }
          @page { size: A4; margin: 12mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        .sheet table { border-collapse: collapse; width: 100%; }
        .sheet th, .sheet td { border: 1px solid #333; padding: 4px 6px; vertical-align: top; }
        .sheet thead th { background: #D6E4F0; text-align: left; }
        .sheet .meta th { background: #D6E4F0; width: 32%; text-align: left; }
      `}</style>

      <div className="no-print mb-4 flex items-center justify-between">
        <a href={`/admin/akce/${event.id}`} className="text-sm text-accent hover:underline">
          ← Zpět na akci
        </a>
        <PrintButton />
      </div>

      <div className="sheet mx-auto max-w-[800px] bg-white p-4 text-[12px] leading-snug text-black">
        <h1 className="mb-2 text-center text-2xl font-bold">Prezenční listina</h1>
        <p className="mb-4 text-center text-base">
          Název akce: <span className="font-bold">{event.name}</span>
        </p>

        <table className="meta mb-4">
          <tbody>
            {metaRows.map(([label, value]) => (
              <tr key={label}>
                <th className="font-bold">{label}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table>
          <thead>
            <tr>
              <th style={{ width: "34%" }}>
                Jméno a příjmení *<br />
                (HŮLKOVÝM PÍSMEM)
              </th>
              <th style={{ width: "20%" }}>
                Věk<br />
                (ZAŠKRTNĚTE)
              </th>
              <th style={{ width: "28%" }}>E-mail</th>
              <th style={{ width: "18%" }}>Podpis</th>
            </tr>
          </thead>
          <tbody>
            {participants.map((p) => (
              <tr key={p.id} style={{ height: "42px" }}>
                <td>{`${p.firstName} ${p.lastName}`.toUpperCase()}</td>
                <td>
                  <AgeCell category={p.ageCategory} />
                </td>
                <td>{p.email}</td>
                <td>&nbsp;</td>
              </tr>
            ))}
            {Array.from({ length: BLANK_ROWS }).map((_, i) => (
              <tr key={`blank-${i}`} style={{ height: "42px" }}>
                <td>&nbsp;</td>
                <td>
                  <AgeCell />
                </td>
                <td>&nbsp;</td>
                <td>&nbsp;</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-4 text-[10px] italic leading-relaxed">* {ATTENDANCE_GDPR_TEXT}</p>

        <div className="mt-4 bg-[#D6E4F0] p-2 font-bold">Potvrzení uvedených údajů</div>
        <div className="mt-4 flex justify-between">
          <span>Datum: ……………………………………</span>
          <span>Podpis lektora: ………………………………………………………………….</span>
        </div>

        <div className="mt-8 flex items-center justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PUBLICITY_IMAGE_URL} alt="Spolufinancováno Evropskou unií" style={{ height: "36px" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-fakta.png" alt="Fakta o klimatu" style={{ height: "28px" }} />
        </div>
      </div>
    </>
  );
}
