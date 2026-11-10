import { notFound } from "next/navigation";
import { getEventById } from "@/lib/events";
import { listRegistrationsByEvent } from "@/lib/registrations";
import { formatDateTimePlace } from "@/lib/utils";
import {
  ATTENDANCE_EMAIL_TEXT,
  ATTENDANCE_GDPR_TEXT,
  PROJECT_NAME,
  PROJECT_REG_NUMBER,
  PUBLICITY_IMAGE_URL,
} from "@/lib/constants";
import type { AgeCategory } from "@/lib/types";
import { getOutput, outputDisplayName } from "@/lib/zpp";
import PrintButton from "./PrintButton";
import { ORGANIZATION } from "@/config/organizace";

export const dynamic = "force-dynamic";

// Cílový počet řádků na listině – doplníme prázdné, aby jich bylo vždy aspoň tolik.
const MIN_ROWS = 15;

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

// "Druh a číslo výstupu" se odvozuje z typu akce (config/projekt.ts); starý
// ručně vybraný text zůstává jen jako záloha u neznámého typu.
function outputLabel(eventType: string, legacy?: string): string {
  const o = getOutput(eventType);
  return o ? outputDisplayName(o) : legacy ?? "";
}

// Dvě varianty listiny:
//  - výchozí: předvyplněná jmény přihlášených (akce s online registrací),
//  - ?varianta=prazdna: prázdná se sloupcem pro e-mail (akce bez registrace,
//    např. živé nahrávání). ŘO v připomínkách k 1. ZoR upozornil, že příjemce
//    musí mít kontakty účastníků pro evaluaci (RoPD bod 20.2).
export default async function AttendanceSheetPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { varianta?: string };
}) {
  const event = await getEventById(params.id);
  if (!event) notFound();

  const blank = searchParams.varianta === "prazdna";
  const regs = blank ? [] : await listRegistrationsByEvent(params.id);
  const participants = regs.filter((r) => r.status === "participant");
  const blankRows = Math.max(0, MIN_ROWS - participants.length);

  const metaRows: [string, string][] = [
    ["Název projektu:", PROJECT_NAME],
    ["Registrační číslo:", PROJECT_REG_NUMBER],
    ["Druh a číslo výstupu:", outputLabel(event.eventType, event.outputTypeAndNumber)],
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
        .sheet .rows td { height: 48px; }
        .sheet .age { font-size: 8.5px; line-height: 1.2; white-space: nowrap; }
      `}</style>

      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <a href={`/admin/akce/${event.id}`} className="text-sm text-accent hover:underline">
          ← Zpět na akci
        </a>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted">Varianta:</span>
          <a
            href={`/admin/akce/${event.id}/prezencni-listina`}
            className={blank ? "text-accent hover:underline" : "font-bold text-dark"}
          >
            předvyplněná jmény přihlášených
          </a>
          <a
            href={`/admin/akce/${event.id}/prezencni-listina?varianta=prazdna`}
            className={blank ? "font-bold text-dark" : "text-accent hover:underline"}
          >
            prázdná s e-mailem
          </a>
          <PrintButton />
        </div>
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
              <th style={{ width: blank ? "28%" : "36%" }}>
                Jméno a příjmení *<br />
                (HŮLKOVÝM PÍSMEM)
              </th>
              {blank ? (
                <th style={{ width: "36%" }}>
                  E-mail *<br />
                  (ČITELNĚ)
                </th>
              ) : null}
              <th style={{ width: blank ? "12%" : "22%" }}>
                Věk
                {blank ? <br /> : " "}
                (ZAŠKRTNĚTE)
              </th>
              <th style={{ width: blank ? "24%" : "42%" }}>Podpis</th>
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
                {blank ? <td>&nbsp;</td> : null}
                <td>
                  <AgeCell />
                </td>
                <td>&nbsp;</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-2 text-[8px] italic leading-relaxed">
          * {ATTENDANCE_GDPR_TEXT}
          {blank ? ` ${ATTENDANCE_EMAIL_TEXT}` : ""}
        </p>

        <div className="mt-3 flex justify-between">
          <span>Číslo listu: ……………………</span>
          <span>Podpis lektora: ………………………………………………………………….</span>
        </div>

        <div className="mt-3 flex items-center justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PUBLICITY_IMAGE_URL} alt="Spolufinancováno Evropskou unií" style={{ height: "32px" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ORGANIZATION.logo.src} alt={ORGANIZATION.logo.alt} style={{ height: "26px" }} />
        </div>
      </div>
    </>
  );
}
