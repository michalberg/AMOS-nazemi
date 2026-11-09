// Kontrola před podáním ZoR – hledá nesoulady, které ŘO vytýkal v 1. ZoR
// (délka akce vs. ZPP, forma, počty na prezenčních listinách vs. evidence,
// chybějící kontakty, rozsah dílů podcastu, neuzavřené série…).
// Čisté funkce bez přístupu k databázi.

import {
  checkDuration,
  eventCountDate,
  eventDurationMinutes,
  formatDurationRange,
  getOutput,
  needsManualCompletion,
  zorNumberForDate,
} from "./zpp";
import { buildPersons, buildPlneni, participantsByEvent, outputReachTotal, type ReportingData } from "./reporting";
import { nameKey } from "./utils";
import { GOOD_PRACTICE_STATUS_LABELS } from "./types";

export type IssueSeverity = "chyba" | "varovani";

export interface Issue {
  severity: IssueSeverity;
  area: string; // akce / výstup / série / osoby
  title: string; // co je špatně
  detail: string; // proč to vadí a co s tím
  subject: string; // název akce/dílu
  date?: string;
  href?: string;
}

// today = dnešní datum; u akcí od dneška dál se nekontrolují účastníci ani
// docházka (akce ještě neproběhla nebo se teprve zpracovává).
export function buildChecks(
  data: ReportingData,
  from: string | null,
  to: string,
  today: string = to
): Issue[] {
  const issues: Issue[] = [];
  const inPeriod = (d: string) => d <= to && (!from || d >= from);
  const byEvent = participantsByEvent(data);

  // ---------- akce ----------
  for (const e of data.events) {
    // Vícedenní akce patří do období, kdy se započítá (konec); bez konce podle začátku.
    if (!inPeriod(eventCountDate(e) ?? e.date)) continue;
    const o = getOutput(e.eventType);
    const href = `/admin/akce/${e.id}/edit`;
    const base = { area: "Akce", subject: e.name, date: e.date, href };
    const regs = byEvent.get(e.id) ?? [];

    if (o?.multiDay && !e.endDate) {
      issues.push({
        ...base,
        severity: "varovani",
        title: "Chybí datum konce vícedenní akce",
        detail: "Vícedenní akce se do 510 172 započítá až k datu konce. Doplňte ho u akce.",
      });
    }

    if (o && !o.multiDay) {
      // Délku v minutách u vícedenních akcí nekontrolujeme (rozsah je ve dnech).
      const minutes = eventDurationMinutes(e);
      if (minutes === null && o.durationMinutes) {
        issues.push({
          ...base,
          severity: "varovani",
          title: "Chybí čas konce akce",
          detail: `Bez konce nejde ověřit rozsah dle ZPP (${formatDurationRange(o)}). ŘO porovnává čas v ZoR s prezenční listinou i se ZPP.`,
        });
      } else if (minutes !== null) {
        const check = checkDuration(o, minutes);
        if (check === "kratsi") {
          issues.push({
            ...base,
            severity: "chyba",
            title: `Akce trvala ${minutes} min, ZPP stanoví ${formatDurationRange(o)}`,
            detail: "ŘO nemusí akci uznat. Ověřte čas na prezenční listině, případně požádejte o změnu parametru výstupu.",
          });
        } else if (check === "delsi") {
          issues.push({
            ...base,
            severity: "varovani",
            title: `Akce trvala ${minutes} min, ZPP stanoví ${formatDurationRange(o)}`,
            detail: "Čas v ZoR musí sedět s prezenční listinou i s rozsahem v ZPP.",
          });
        }
      }
    }

    if (o) {
      if (o.form !== "hybridni" && (o.form === "online") !== e.isOnline) {
        issues.push({
          ...base,
          severity: "chyba",
          title: `Forma akce (${e.isOnline ? "online" : "prezenční"}) nesouhlasí se ZPP (${o.form === "online" ? "online" : "prezenční"})`,
          detail: "Je potřeba změnové řízení v ISKP21+, nebo opravit údaj u akce.",
        });
      }
    }

    if (!e.ageTargetGroup) {
      issues.push({
        ...base,
        severity: "varovani",
        title: "Chybí cílová věková skupina (RgŠ29)",
        detail: "Bez ní se akce v RgŠ29 počítá podle výchozí hodnoty výstupu.",
      });
    }

    if (e.date >= today) continue;

    if (regs.length === 0) {
      issues.push({
        ...base,
        severity: "chyba",
        title: "Akce nemá žádné účastníky",
        detail: "Doplňte účastníky z prezenční listiny / reportu docházky, jinak chybí v 525 105 a SDP.",
      });
      continue;
    }

    if (!e.isOnline) {
      if (e.signedCount === undefined) {
        issues.push({
          ...base,
          severity: "varovani",
          title: "Není zadán počet podpisů na prezenční listině",
          detail: `V AMOS je ${regs.length} účastníků. Zadejte počet podpisů u akce, ať jde ověřit soulad s prezenční listinou.`,
        });
      } else if (e.signedCount !== regs.length) {
        issues.push({
          ...base,
          severity: "chyba",
          title: `Prezenční listina: ${e.signedCount} podpisů, v AMOS ${regs.length} účastníků`,
          detail: "Počty musí souhlasit s Přehledem účastníků i komentářem v ZoR. Doplňte chybějící osoby, nebo v ZoR vysvětlete rozdíl (např. duplicita).",
        });
      }
    } else if (!regs.some((r) => r.attendedMinutes !== undefined)) {
      issues.push({
        ...base,
        severity: "varovani",
        title: "Nezpracovaná docházka z online akce",
        detail: "Účastníci jsou zatím jen přihlášení. ŘO chce u webinářů doložit skutečnou účast (report docházky / printscreen s identifikací).",
      });
    }

    const noEmail = regs.filter((r) => !r.email.trim()).length;
    if (noEmail > 0) {
      issues.push({
        ...base,
        severity: "varovani",
        title: `${noEmail} účastníků bez kontaktu`,
        detail: "Podle RoPD bodu 20.2 musí příjemce na vyžádání poskytnout kontakty cílové skupiny pro evaluaci. U akcí bez online registrace použijte prázdnou prezenční listinu s e-mailem.",
      });
    }
  }

  // ---------- díly obsahových výstupů ----------
  for (const item of data.outputItems) {
    if (!inPeriod(item.date)) continue;
    const o = getOutput(item.seriesType);
    const base = { area: "Výstup", subject: item.title, date: item.date, href: `/admin/vystupy/${item.id}/edit` };
    if (outputReachTotal(item) === 0) {
      issues.push({
        ...base,
        severity: "varovani",
        title: "Chybí dosah (RgŠ30)",
        detail: "Bez dosahu je RgŠ30 podhodnocená a čísla v ZoR pak nejdou z AMOS doložit.",
      });
    }
    if (o?.durationMinutes) {
      if (!item.durationMinutes) {
        issues.push({
          ...base,
          severity: "varovani",
          title: "Chybí délka dílu",
          detail: `Rozsah dle ZPP: ${formatDurationRange(o)}. Délku jde načíst tlačítkem „Načíst data“ u dílu.`,
        });
      } else if (checkDuration(o, item.durationMinutes) !== "ok") {
        issues.push({
          ...base,
          severity: "chyba",
          title: `Díl má ${item.durationMinutes} min, ZPP stanoví ${formatDurationRange(o)}`,
          detail: "ŘO doporučil u takových dílů podat žádost o změnu parametru výstupu.",
        });
      }
    }
    if (!item.ageTargetGroup) {
      issues.push({
        ...base,
        severity: "varovani",
        title: "Chybí cílová věková skupina (RgŠ29)",
        detail: "Doplňte u dílu.",
      });
    }
  }

  // ---------- série ----------
  const { outputs } = buildPlneni(data, to);
  for (const p of outputs) {
    const o = p.output;
    if (!needsManualCompletion(o) || o.kind === "komunita") {
      if (!needsManualCompletion(o) && p.units > o.runs) {
        issues.push({
          severity: "varovani",
          area: "Série",
          subject: `${o.code} ${o.label}`,
          title: `Realizováno ${p.units} akcí, ZPP počítá s ${o.runs}`,
          detail: "Akce nad rámec četnosti se do 510 172 nad cílovou hodnotu nepočítají – zvažte změnu.",
          href: "/admin/plneni",
        });
      }
      continue;
    }
    for (const r of p.runs) {
      const label = `${o.code} ${o.label}${o.runs > 1 ? ` – ${r.run}. běh` : ""}`;
      if (!r.completedDate && o.unitsPerRun > 1 && r.units >= o.unitsPerRun) {
        issues.push({
          severity: "varovani",
          area: "Série",
          subject: label,
          title: "Série je kompletní, ale není uzavřená",
          detail: "Neuzavřená série se nepočítá do 510 172 ani do SDP RgŠ27–29. Uzavřete ji na stránce Plnění výstupů.",
          href: "/admin/plneni",
        });
      }
      if (r.units > o.unitsPerRun) {
        issues.push({
          severity: "varovani",
          area: "Série",
          subject: label,
          title: `Série má ${r.units} dílů, ZPP počítá s ${o.unitsPerRun}`,
          detail: "Zkontrolujte přiřazení akcí k běhům série.",
          href: "/admin/plneni",
        });
      }
    }
  }

  // ---------- příklady dobré praxe ----------
  const zorNow = zorNumberForDate(to);
  for (const p of outputs) {
    const o = p.output;
    const gp = data.goodPractices?.find((g) => g.outputId === o.id);
    const status = gp?.status ?? "nezahajeno";
    const base = { area: "Příklad dobré praxe", subject: `${o.code} ${o.label}`, href: `/admin/plneni/pdp/${o.id}` };
    if (status === "nezahajeno" && p.units > 0) {
      issues.push({
        ...base,
        severity: "varovani",
        title: "Výstup už má realizace, příklad dobré praxe není zahájen",
        detail: "Ke každému výstupu ZPP je potřeba zpracovat jeden příklad dobré praxe.",
      });
    }
    if (status !== "nezahajeno" && status !== "schvaleno" && !gp?.owner) {
      issues.push({
        ...base,
        severity: "varovani",
        title: "Rozpracovaný příklad nemá vlastníka",
        detail: "Doplňte, kdo z týmu za příklad odpovídá.",
      });
    }
    if (
      zorNow !== null &&
      gp?.plannedZor !== undefined &&
      gp.plannedZor <= zorNow &&
      !["odevzdano", "pripominky-ro", "schvaleno"].includes(status)
    ) {
      issues.push({
        ...base,
        severity: gp.plannedZor < zorNow ? "chyba" : "varovani",
        title: `Příklad má být odevzdán v ${gp.plannedZor}. ZoR, stav: ${GOOD_PRACTICE_STATUS_LABELS[status]}`,
        detail: "Odevzdání bylo naplánováno do tohoto nebo dřívějšího sledovaného období.",
      });
    }
    if (status === "pripominky-ro") {
      issues.push({
        ...base,
        severity: "varovani",
        title: "Příklad má nevypořádané připomínky ŘO",
        detail: gp?.roComments ? gp.roComments.slice(0, 200) : "Vypořádejte připomínky a odevzdejte znovu.",
      });
    }
  }

  // ---------- komunita ----------
  for (const o of outputs.filter((p) => p.output.kind === "komunita")) {
    const hasSnapshot = data.snapshots.some((s) => s.outputId === o.output.id && inPeriod(s.date));
    if (!hasSnapshot) {
      issues.push({
        severity: "varovani",
        area: "Komunita",
        subject: o.output.label,
        title: "V období není zadán počet členů",
        detail: "Zadejte aktuální počet členů na stránce Plnění výstupů.",
        href: "/admin/plneni",
      });
    }
  }

  // ---------- osoby: možné duplicity ----------
  const { persons } = buildPersons(data, to);
  const byName = new Map<string, typeof persons>();
  for (const p of persons) {
    const k = nameKey(`${p.firstName} ${p.lastName}`);
    byName.set(k, [...(byName.get(k) ?? []), p]);
  }
  for (const group of Array.from(byName.values())) {
    if (group.length < 2) continue;
    issues.push({
      severity: "varovani",
      area: "Osoby",
      subject: `${group[0].firstName} ${group[0].lastName}`,
      title: `Stejné jméno ${group.length}× jako různé osoby`,
      detail: `Pravděpodobně jedna osoba zapsaná jednou s e-mailem a jednou bez (${group
        .map((p) => p.email || "bez e-mailu")
        .join(", ")}). V 525 105 se pak počítá dvakrát – sjednoťte údaje, nebo v Přehledu účastníků vysvětlete, že jde o různé osoby.`,
    });
  }

  const rank = { chyba: 0, varovani: 1 };
  return issues.sort(
    (a, b) => rank[a.severity] - rank[b.severity] || (a.date ?? "").localeCompare(b.date ?? "")
  );
}
