// Parser Zoom „Attendee Report" (CSV export z webináře).
//
// Report obsahuje několik dílčích tabulek (Host / Panelist / Attendee Details).
// Nás zajímá sekce „Attendee Details": deduplikujeme podle e-mailu a sečteme
// dobu účasti. Jeden člověk se může připojit vícekrát (a klidně z více zařízení
// současně) – proto kromě prostého součtu počítáme i reálnou přítomnost po
// sloučení překrývajících se intervalů (to je hodnota, podle které se rozhoduje
// o splnění prahu).

export interface ZoomAttendee {
  name: string;
  email: string;
  minutes: number; // reálná přítomnost po sloučení překryvů (a případném ořezu), zaokrouhleno
  rawMinutes: number; // prostý součet „Time in Session" přes všechna připojení
  sessions: number; // počet připojení (řádků) v reportu
}

export interface ZoomParseResult {
  ok: boolean;
  error?: string;
  topic?: string;
  attendees: ZoomAttendee[];
}

export interface ParseOptions {
  // Počítat účast až od tohoto času (HH:mm), např. když byli reální účastníci
  // vpuštěni později než začala technická příprava. Připojení dřív se ořízne.
  countFrom?: string;
  // Datum akce (YYYY-MM-DD) – kvůli ukotvení countFrom ke konkrétnímu dni.
  eventDate?: string;
}

// --- CSV řádkový parser (zvládá uvozovky a čárky uvnitř buněk) ---
function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

// Zoom čas: "23.06.2026 02:41:35 PM", "06/23/2026 14:41:35" nebo
// "2026-06-23 14:41" (podle jazyka účtu Zoom) → minuty od půlnoci daného dne.
// Datum se nepoužívá, takže na pořadí dne a měsíce nezáleží.
// Pracujeme jen s lokálním časem reportu (vše ve stejné zóně), takže nám stačí
// minuty v rámci dne pro porovnání a slučování intervalů.
function parseZoomTime(s: string): number | null {
  const m = s
    .trim()
    .match(/(\d{1,4})[./-]\s*(\d{1,2})[./-]\s*(\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i);
  if (!m) return null;
  let hour = parseInt(m[4], 10);
  const min = parseInt(m[5], 10);
  const ampm = m[7]?.toUpperCase();
  if (ampm === "PM" && hour !== 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;
  return hour * 60 + min + (m[6] ? parseInt(m[6], 10) : 0) / 60;
}

function parseCountFrom(countFrom?: string): number | null {
  if (!countFrom) return null;
  const m = countFrom.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

// Sloučí intervaly [start,end] (v minutách) a vrátí celkovou délku pokrytí.
function mergedLength(intervals: Array<[number, number]>): number {
  if (intervals.length === 0) return 0;
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  let total = 0;
  let [cs, ce] = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    const [s, e] = sorted[i];
    if (s <= ce) {
      ce = Math.max(ce, e);
    } else {
      total += ce - cs;
      [cs, ce] = [s, e];
    }
  }
  total += ce - cs;
  return total;
}

interface Acc {
  name: string;
  email: string;
  rawMinutes: number;
  sessions: number;
  intervals: Array<[number, number]>;
}

export function parseZoomReport(
  csvText: string,
  opts: ParseOptions = {}
): ZoomParseResult {
  const lines = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const cutoff = parseCountFrom(opts.countFrom);

  // Najdi řádek "Attendee Details" a hlavičku hned za ním.
  let headerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^Attendee Details/i.test(lines[i].trim())) {
      headerIdx = i + 1;
      break;
    }
  }
  if (headerIdx === -1 || headerIdx >= lines.length) {
    return {
      ok: false,
      error:
        "V souboru se nepodařilo najít sekci 'Attendee Details' – je to opravdu Zoom Attendee Report (CSV)?",
      attendees: [],
    };
  }

  const header = parseCsvLine(lines[headerIdx]);
  const col = (name: string) =>
    header.findIndex((h) => h.toLowerCase() === name.toLowerCase());
  const iEmail = col("Email");
  const iName = col("User Name (Original Name)");
  const iJoin = col("Join Time");
  const iLeave = col("Leave Time");
  const iMinutes = col("Time in Session (minutes)");
  const iAttended = col("Attended");

  if (iEmail === -1 || iMinutes === -1) {
    return {
      ok: false,
      error: "Sekce 'Attendee Details' nemá očekávané sloupce (Email, Time in Session).",
      attendees: [],
    };
  }

  const byEmail = new Map<string, Acc>();
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    // Konec sekce / další tabulka (řádek bez čárky nebo název sekce).
    if (/Details\s*$/i.test(raw.trim()) && !raw.includes("@")) break;

    const cells = parseCsvLine(raw);
    if (cells.length <= iMinutes) continue;
    const email = (cells[iEmail] || "").trim().toLowerCase();
    if (!email || !email.includes("@")) continue;
    if (iAttended !== -1 && cells[iAttended] && cells[iAttended].toLowerCase() === "no") {
      continue;
    }

    const sessionMinutes = parseInt(cells[iMinutes], 10);
    if (isNaN(sessionMinutes)) continue;

    let acc = byEmail.get(email);
    if (!acc) {
      acc = {
        name: (cells[iName] || "").trim() || email,
        email,
        rawMinutes: 0,
        sessions: 0,
        intervals: [],
      };
      byEmail.set(email, acc);
    }
    acc.rawMinutes += sessionMinutes;
    acc.sessions += 1;

    // Interval pro sloučení/ořez – pokud máme join i leave čas.
    const join = iJoin !== -1 ? parseZoomTime(cells[iJoin] || "") : null;
    const leave = iLeave !== -1 ? parseZoomTime(cells[iLeave] || "") : null;
    if (join != null && leave != null && leave > join) {
      const start = cutoff != null ? Math.max(join, cutoff) : join;
      if (leave > start) acc.intervals.push([start, leave]);
    }
  }

  const attendees: ZoomAttendee[] = Array.from(byEmail.values()).map((a) => {
    // Když máme intervaly, použij reálnou (sloučenou, případně oříznutou) přítomnost.
    // Jinak padáme zpět na prostý součet z reportu.
    const merged =
      a.intervals.length > 0 ? mergedLength(a.intervals) : a.rawMinutes;
    return {
      name: a.name,
      email: a.email,
      minutes: Math.round(merged),
      rawMinutes: a.rawMinutes,
      sessions: a.sessions,
    };
  });

  attendees.sort((a, b) => b.minutes - a.minutes);

  // Téma webináře z hlavičkové sekce (nepovinné, jen pro kontrolu admina).
  let topic: string | undefined;
  const topicHeaderIdx = lines.findIndex((l) => /^Topic,/i.test(l.trim()));
  if (topicHeaderIdx !== -1 && topicHeaderIdx + 1 < lines.length) {
    topic = parseCsvLine(lines[topicHeaderIdx + 1])[0] || undefined;
  }

  return { ok: true, topic, attendees };
}
