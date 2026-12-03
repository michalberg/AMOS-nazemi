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
import { buildPlneni, participantsByEvent, outputReachTotal, personKey, pragueDate, type ReportingData } from "./reporting";
import { nameKey } from "./utils";
import { GOOD_PRACTICE_STATUS_LABELS } from "./types";

export type IssueSeverity = "chyba" | "varovani";

// Záznam osoby pro rychlou opravu duplicity (registrace na akci nebo do komunity).
export interface DuplicateRecord {
  kind: "registrace" | "komunita";
  id: string;
  eventId?: string;
  label: string;
  date: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface Issue {
  severity: IssueSeverity;
  area: string; // akce / výstup / série / osoby
  title: string; // co je špatně
  detail: string; // proč to vadí a co s tím
  subject: string; // název akce/dílu
  date?: string;
  href?: string;
  duplicates?: DuplicateRecord[];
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
        detail: "Doplňte účastníky z prezenční listiny / reportu docházky (například ze Zoomu), jinak chybí v 525 105 a SDP.",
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
        detail: "Účastníci jsou zatím jen přihlášení. ŘO chce u webinářů doložit skutečnou účast (report docházky, například ze Zoomu / printscreen s identifikací).",
      });
    }

    // NaZemi: ŘO potvrdil, že kontakt nemusí mít úplně každý účastník.
    // Upozorňujeme až tehdy, když chybí u více než poloviny účastníků akce.
    const noEmail = regs.filter((r) => !r.email.trim()).length;
    if (noEmail * 2 > regs.length) {
      issues.push({
        ...base,
        severity: "varovani",
        title: `${noEmail} z ${regs.length} účastníků bez kontaktu`,
        detail: "Podle RoPD bodu 20.2 musí příjemce na vyžádání poskytnout kontakty cílové skupiny pro evaluaci. Podle ŘO nemusí kontakt mít každý účastník, ale u většiny by měl být. U akcí bez online registrace použijte prázdnou prezenční listinu s e-mailem.",
      });
    }

    const ageUnverified = regs.filter((r) => r.ageUnverified).length;
    if (ageUnverified > 0) {
      issues.push({
        ...base,
        severity: "varovani",
        title: `${ageUnverified} účastníků s neověřenou věkovou kategorií`,
        detail: "Účastníci doplnění z reportu docházky mají věk jen odhadnutý (30–64 let). Věková kategorie jde do Přehledu účastníků 525 105 – opravte ji v detailu akce.",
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
        // Příklady dobré praxe nejsou přílohou ZoR – jen upozornění, ne chyba.
        severity: "varovani",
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
  // Stejné jméno u více „osob“ (různý nebo chybějící e-mail) – v 525 105 by se
  // počítaly víckrát. U každého záznamu je odkaz na akci a nabídka sjednotit
  // e-mail (viz stránka Kontrola).
  const eventById = new Map(data.events.map((e) => [e.id, e]));
  const records: DuplicateRecord[] = [];
  for (const r of data.registrations) {
    const e = eventById.get(r.eventId);
    if (r.status !== "participant" || !e || e.date > to) continue;
    records.push({
      kind: "registrace",
      id: r.id,
      eventId: e.id,
      label: e.name,
      date: e.date,
      firstName: r.firstName,
      lastName: r.lastName,
      email: r.email.trim().toLowerCase(),
    });
  }
  for (const m of data.communityMembers ?? []) {
    const o = getOutput(m.outputId);
    if (!o?.communitySignup?.countIn525105) continue;
    const date = pragueDate(m.createdAt);
    if (date > to) continue;
    records.push({
      kind: "komunita",
      id: m.id,
      label: `Registrace: ${o.communitySignup.title}`,
      date,
      firstName: m.firstName,
      lastName: m.lastName,
      email: m.email.trim().toLowerCase(),
    });
  }
  const byName = new Map<string, DuplicateRecord[]>();
  for (const rec of records) {
    const k = nameKey(`${rec.firstName} ${rec.lastName}`);
    byName.set(k, [...(byName.get(k) ?? []), rec]);
  }
  for (const group of Array.from(byName.values())) {
    const persons = new Set(group.map((r) => personKey(r)));
    if (persons.size < 2) continue;
    const emails = Array.from(new Set(group.map((r) => r.email).filter(Boolean)));
    issues.push({
      severity: "varovani",
      area: "Osoby",
      subject: `${group[0].firstName} ${group[0].lastName}`,
      title: `Stejné jméno ${persons.size}× jako různé osoby`,
      detail:
        emails.length > 0
          ? "Pokud jde o jednu osobu, sjednoťte e-mail níže – v indikátoru 525 105 se pak počítá jednou. Pokud jde o různé osoby, nic neměňte, Přehled účastníků k nim doplní poznámku."
          : "Pokud jde o jednu osobu, sjednoťte zápis jména v akci. Pokud jde o různé osoby, nic neměňte.",
      duplicates: group.sort((a, b) => a.date.localeCompare(b.date)),
    });
  }

  // Stejný e-mail u různých jmen – v 525 105 se počítají jako různé osoby
  // (sdílená adresa páru či rodiny). Pokud jde o jednu osobu s jinak zapsaným
  // jménem, je potřeba jméno sjednotit.
  const byEmail = new Map<string, DuplicateRecord[]>();
  for (const rec of records) {
    if (!rec.email) continue;
    byEmail.set(rec.email, [...(byEmail.get(rec.email) ?? []), rec]);
  }
  for (const [email, group] of Array.from(byEmail.entries())) {
    const names = new Set(group.map((r) => nameKey(`${r.firstName} ${r.lastName}`)));
    if (names.size < 2) continue;
    issues.push({
      severity: "varovani",
      area: "Osoby",
      subject: email,
      title: `Stejný e-mail u ${names.size} různých jmen`,
      detail:
        "Pokud e-mail sdílí víc lidí (pár, rodina), je vše v pořádku a každý se počítá zvlášť. Pokud jde o jednu osobu s různě zapsaným jménem, opravte jméno v akci – jinak se v 525 105 počítá víckrát.",
      duplicates: group.sort((a, b) => a.date.localeCompare(b.date)),
    });
  }

  const rank = { chyba: 0, varovani: 1 };
  return issues.sort(
    (a, b) => rank[a.severity] - rank[b.severity] || (a.date ?? "").localeCompare(b.date ?? "")
  );
}
