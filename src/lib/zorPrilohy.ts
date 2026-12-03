import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { PROJECT_REPORTING } from "@/config/projekt";
import { PROJECT_NAME, PROJECT_REG_NUMBER } from "./constants";
import {
  SDP_EVENT_KIND_LABELS,
  type AgeCategory,
} from "./types";
import { eventDurationMinutes, formatMinutes, needsManualCompletion, zorNumberForDate } from "./zpp";
import { buildPersons, buildPlneni, type OsvetovaAkce, type ReportingData } from "./reporting";
import { nameKey } from "./utils";
import { ORGANIZATION } from "@/config/organizace";

// Generování povinných příloh ZoR výzvy 02_24_038 vyplněním oficiálních vzorů
// (src/templates/zor/*.xlsx, staženo z dokumentace k výzvě na opjak.cz).
// Vzor se upravuje přímo v XML listů, aby zůstaly zachované číselníky
// (rozbalovací seznamy), vzorce i formátování. Obě přílohy jsou kumulativní:
// obsahují vše od začátku projektu do zvoleného data, u každého řádku je
// pořadové číslo ZoR podle harmonogramu v config/projekt.ts.

const TEMPLATE_DIR = path.join(process.cwd(), "src", "templates", "zor");
const SOUPISKA_FILE = "Soupiska-k-plneni-indikatoru-510-172.xlsx";
const PREHLED_FILE = "Prehled-ucastniku-OV_indikator-525-105.xlsx";

// List 1 = titulní list, list 2 = soupiska (pořadí dle workbook.xml vzorů).
const TITLE_SHEET = "xl/worksheets/sheet1.xml";
const DATA_SHEET = "xl/worksheets/sheet2.xml";
const FIRST_DATA_ROW = 4;

type CellValue = string | number;

function xmlEscape(s: string): string {
  return s
    // Řídicí znaky (např. z kopírování) nejsou v XML povolené – soubor by byl poškozený.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function colIndex(col: string): number {
  return col.split("").reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
}

function cellXml(ref: string, attrs: string, value: CellValue): string {
  // Zachovat styl (s="…"), zahodit typ a případný vzorec.
  const style = attrs.match(/\ss="\d+"/)?.[0] ?? "";
  if (typeof value === "number") return `<c r="${ref}"${style}><v>${value}</v></c>`;
  return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
}

// Zapíše hodnotu do buňky listu. Existující buňku nahradí (se zachováním
// stylu), chybějící vloží do řádku na správné místo podle sloupce.
function setCell(xml: string, ref: string, value: CellValue): string {
  const existing = new RegExp(`<c r="${ref}"([^>]*?)(?:/>|>[\\s\\S]*?</c>)`);
  const m = xml.match(existing);
  // Náhrada funkcí – v textu (název akce, jméno) může být „$&“ apod., které by
  // řetězcová náhrada interpretovala jako speciální vzor a rozbila XML.
  if (m) return xml.replace(existing, () => cellXml(ref, m[1], value));

  const [, col, rowStr] = ref.match(/^([A-Z]+)(\d+)$/)!;
  const rowRe = new RegExp(`(<row r="${rowStr}"[^>]*?)(/>|>([\\s\\S]*?)</row>)`);
  const rm = xml.match(rowRe);
  if (!rm) {
    // Víc záznamů, než má vzor připravených řádků – řádky se plní postupně,
    // takže nový řádek patří na konec sheetData.
    const newRow = `<row r="${rowStr}">${cellXml(ref, "", value)}</row>`;
    return xml.replace("</sheetData>", () => `${newRow}</sheetData>`);
  }
  const cells = rm[3] ?? "";
  const newCell = cellXml(ref, "", value);
  // Vložit před první buňku s vyšším sloupcem.
  let inserted = false;
  const merged = cells.replace(/<c r="([A-Z]+)\d+"/g, (all: string, c: string) => {
    if (!inserted && colIndex(c) > colIndex(col)) {
      inserted = true;
      return newCell + all;
    }
    return all;
  });
  const body = inserted ? merged : cells + newCell;
  return xml.replace(rowRe, () => `${rm[1]}>${body}</row>`);
}

async function fillTemplate(
  file: string,
  title: [string, CellValue][],
  rows: CellValue[][],
  columns: string[]
): Promise<Buffer> {
  const zip = await JSZip.loadAsync(await readFile(path.join(TEMPLATE_DIR, file)));

  let titleXml = await zip.file(TITLE_SHEET)!.async("string");
  for (const [ref, v] of title) titleXml = setCell(titleXml, ref, v);
  zip.file(TITLE_SHEET, titleXml);

  let dataXml = await zip.file(DATA_SHEET)!.async("string");
  rows.forEach((row, i) => {
    const r = FIRST_DATA_ROW + i;
    row.forEach((v, j) => {
      if (v === "" || v === undefined) return;
      dataXml = setCell(dataXml, `${columns[j]}${r}`, v);
    });
  });
  zip.file(DATA_SHEET, dataXml);

  // Přepočítat vzorce (součet akcí, název KA) při otevření v Excelu.
  let wb = await zip.file("xl/workbook.xml")!.async("string");
  wb = wb.replace(/<calcPr([^>]*?)\/>/, (all, attrs: string) =>
    attrs.includes("fullCalcOnLoad") ? all : `<calcPr${attrs} fullCalcOnLoad="1"/>`
  );
  zip.file("xl/workbook.xml", wb);

  // calcChain (pořadí výpočtu) po úpravě buněk neplatí – odstranit soubor
  // i odkazy na něj, jinak Excel hlásí poškozený obsah a nabízí opravu.
  if (zip.file("xl/calcChain.xml")) {
    zip.remove("xl/calcChain.xml");
    const ct = await zip.file("[Content_Types].xml")!.async("string");
    zip.file("[Content_Types].xml", ct.replace(/<Override[^>]*PartName="\/xl\/calcChain\.xml"[^>]*\/>/, ""));
    const relsPath = "xl/_rels/workbook.xml.rels";
    const rels = await zip.file(relsPath)!.async("string");
    zip.file(relsPath, rels.replace(/<Relationship[^>]*Target="calcChain\.xml"[^>]*\/>/, ""));
  }

  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

function titleCells(): [string, CellValue][] {
  return [
    ["C4", ORGANIZATION.legalName],
    ["C5", PROJECT_REG_NUMBER],
    ["C6", PROJECT_NAME],
  ];
}

// ---------- Soupiska k plnění indikátoru 510 172 ----------

const FORM_TEXT = { prezencni: "prezenční ", online: "online ", hybridni: "hybridní" } as const;

function dmy(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

function my(iso: string): string {
  const [y, m] = iso.split("-");
  return `${m}.${y.slice(2)}`;
}

function typVystupu(a: OsvetovaAkce): string {
  const label = SDP_EVENT_KIND_LABELS[a.output.sdpKind];
  const other = a.output.sdpKind === "jine" ? a.output.sdpKindOther : undefined;
  const base = label.charAt(0).toLowerCase() + label.slice(1);
  return other ? `${base}: ${other}` : base;
}

function rozsah(a: OsvetovaAkce, data: ReportingData): string {
  if (a.eventIds.length === 1 && a.units === 1 && !a.output.multiDay) {
    const e = data.events.find((x) => x.id === a.eventIds[0]);
    const min = e ? eventDurationMinutes(e) : null;
    if (e && min !== null) return `${formatMinutes(min)} (${e.startTime}–${e.endTime})`;
  }
  return a.output.scope;
}

function datumKonani(a: OsvetovaAkce): string {
  const first = a.firstDate ?? a.date;
  // NaZemi: samostatný díl obsahu (bez ručního uzavírání) má jedno datum.
  if (a.units > 1 || (a.output.kind !== "akce" && needsManualCompletion(a.output))) return `${my(first)} - ${my(a.date)}`;
  if (a.output.multiDay && first !== a.date) return `${dmy(first)} - ${dmy(a.date)}`;
  return dmy(a.date);
}

export async function buildSoupiska510172(data: ReportingData, to: string): Promise<Buffer> {
  const { akce } = buildPlneni(data, to);
  const rows = akce.map((a) => {
    const notes: string[] = [a.title];
    if (a.output.themes.length > 1) {
      notes.push(`Výstup spadá pod témata ${a.output.themes.join(", ")}.`);
    }
    if (a.units > 1) notes.push(`Série: ${a.units} × ${a.output.unitLabel}.`);
    return [
      PROJECT_REPORTING.keyActivityCode, // B Číslo KA
      PROJECT_REPORTING.themeLabels[a.output.themes[0]] ?? a.output.themes[0], // D Téma
      a.output.code, // E Číslo výstupu dle ZPP
      zorNumberForDate(a.date) ?? "", // F Pořadové číslo ZoR
      typVystupu(a), // G Typ výstupu
      a.output.methods, // H Metody
      FORM_TEXT[a.output.form], // I Forma
      rozsah(a, data), // J Rozsah
      1, // K Počet skutečně zrealizovaných akcí
      datumKonani(a), // L Datum konání
      notes.join(" "), // M Poznámka
    ];
  });
  return fillTemplate(SOUPISKA_FILE, titleCells(), rows, ["B", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M"]);
}

// ---------- Přehled účastníků občanského vzdělávání (525 105) ----------

const TARGET_GROUP: Record<AgeCategory, string> = {
  1: "mládež (15–29 let)",
  2: "osoby v produktivním věku (30–64 let)",
  3: "senioři (65 a více let)",
};

export async function buildPrehled525105(data: ReportingData, to: string): Promise<Buffer> {
  const { persons } = buildPersons(data, to);
  const sorted = persons
    .map((p) => ({ p, zor: zorNumberForDate(p.firstDate) ?? 0 }))
    .sort(
      (a, b) =>
        a.zor - b.zor ||
        a.p.lastName.localeCompare(b.p.lastName, "cs") ||
        a.p.firstName.localeCompare(b.p.firstName, "cs")
    );
  // Stejné jméno u různých osob – vzor chce v poznámce vysvětlení.
  const nameCounts = new Map<string, number>();
  for (const { p } of sorted) {
    const k = nameKey(`${p.firstName} ${p.lastName}`);
    nameCounts.set(k, (nameCounts.get(k) ?? 0) + 1);
  }
  const rows = sorted.map(({ p, zor }) => {
    const sameName = (nameCounts.get(nameKey(`${p.firstName} ${p.lastName}`)) ?? 0) > 1;
    return [
      `${p.lastName} ${p.firstName}`.trim(), // C Příjmení a jméno
      TARGET_GROUP[p.ageCategory] ?? "", // D Cílová skupina
      p.firstOutputCode, // E Číslo výstupu dle ZPP
      sameName
        ? `Nejde o duplicitu – jiná osoba se stejným jménem (první účast ${dmy(p.firstDate)}, kontakt evidován u příjemce).`
        : "", // F Poznámka
      zor || "", // G Pořadové číslo ZoR
    ];
  });
  return fillTemplate(PREHLED_FILE, titleCells(), rows, ["C", "D", "E", "F", "G"]);
}
