// Kontrola konzistence konfigurace (organizace.ts, projekt.ts). Volá se při
// načtení src/lib/zpp.ts, takže chybná konfigurace zastaví build i start
// aplikace s konkrétní hláškou, místo aby se projevila chybnými čísly v ZoR.

import { INDICATORS, PROJECT_REPORTING, ZOR_SCHEDULE, ZPP_OUTPUTS, type ZppOutputConfig } from "./projekt";
import { ORGANIZATION } from "./organizace";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function validateConfig(): string[] {
  const problems: string[] = [];
  const outputs: readonly ZppOutputConfig[] = ZPP_OUTPUTS;

  // Výstupy
  const ids = new Set<string>();
  const codes = new Set<string>();
  for (const o of outputs) {
    const where = `výstup "${o.id}"`;
    if (!/^[a-z0-9-]+$/.test(o.id)) problems.push(`${where}: id smí obsahovat jen malá písmena, číslice a pomlčky.`);
    if (ids.has(o.id)) problems.push(`${where}: duplicitní id.`);
    if (codes.has(o.code)) problems.push(`${where}: duplicitní číslo výstupu ${o.code}.`);
    ids.add(o.id);
    codes.add(o.code);
    if (!Number.isInteger(o.runs) || o.runs < 1) problems.push(`${where}: runs musí být celé číslo ≥ 1.`);
    if (!Number.isInteger(o.unitsPerRun) || o.unitsPerRun < 1) problems.push(`${where}: unitsPerRun musí být celé číslo ≥ 1.`);
    if (o.multiDay && o.kind !== "akce") problems.push(`${where}: multiDay jde nastavit jen u akce.`);
    if (o.multiDay && o.unitsPerRun > 1) problems.push(`${where}: vícedenní akce nemůže být série (unitsPerRun > 1).`);
    if (o.kind !== "akce" && !o.channel) problems.push(`${where}: obsah a komunita potřebují channel (RgŠ30).`);
    if (o.durationMinutes && o.durationMinutes.max !== undefined && o.durationMinutes.max < o.durationMinutes.min) {
      problems.push(`${where}: durationMinutes.max je menší než min.`);
    }
    if (o.topics.length === 0) problems.push(`${where}: chybí téma (topics, RgŠ27).`);
    if (o.topics.includes("jine") && !o.topicOther) problems.push(`${where}: téma "jine" potřebuje topicOther.`);
    if (o.sdpKind === "jine" && !o.sdpKindOther) problems.push(`${where}: sdpKind "jine" potřebuje sdpKindOther.`);
    if (o.channel === "jine" && !o.channelOther) problems.push(`${where}: channel "jine" potřebuje channelOther.`);
    if (o.themes.length === 0) problems.push(`${where}: chybí téma podaktivity (themes).`);
    if (o.communitySignup && o.kind !== "komunita") {
      problems.push(`${where}: communitySignup jde nastavit jen u komunity.`);
    }
    if (o.communitySignup?.inviteUrl && !/^https:\/\//.test(o.communitySignup.inviteUrl)) {
      problems.push(`${where}: communitySignup.inviteUrl musí začínat https://.`);
    }
    for (const t of o.themes) {
      if (!PROJECT_REPORTING.themeLabels[t]) {
        problems.push(`${where}: téma podaktivity "${t}" chybí v PROJECT_REPORTING.themeLabels.`);
      }
    }
  }
  if (!outputs.some((o) => o.kind === "akce")) problems.push("Projekt musí mít aspoň jeden výstup typu akce.");
  if (outputs.filter((o) => o.communitySignup).length > 1) {
    problems.push("Registrační formulář komunity (communitySignup) může mít jen jeden výstup.");
  }

  // Indikátory
  for (const role of ["organizace", "akce", "produkt", "osoby"] as const) {
    const n = INDICATORS.filter((i) => i.role === role).length;
    if (n !== 1) problems.push(`Indikátor s rolí "${role}" musí být v INDICATORS právě jednou (je ${n}×).`);
  }
  const akce = INDICATORS.find((i) => i.role === "akce");
  const runs = outputs.reduce((s, o) => s + o.runs, 0);
  if (akce && akce.target !== runs) {
    problems.push(`Cílová hodnota indikátoru ${akce.code} (${akce.target}) nesedí se součtem četností výstupů (${runs}).`);
  }

  // Harmonogram ZoR
  const { projectStart, firstPeriodEnd, periodMonths, projectEnd } = ZOR_SCHEDULE;
  if (![projectStart, projectEnd].every((d) => ISO.test(d)) || (firstPeriodEnd !== undefined && !ISO.test(firstPeriodEnd))) {
    problems.push("ZOR_SCHEDULE: data musí být ve formátu YYYY-MM-DD.");
  } else if (!(projectStart < projectEnd)) {
    problems.push("ZOR_SCHEDULE: musí platit projectStart < projectEnd.");
  } else if (firstPeriodEnd !== undefined && !(projectStart < firstPeriodEnd && firstPeriodEnd <= projectEnd)) {
    problems.push("ZOR_SCHEDULE: musí platit projectStart < firstPeriodEnd ≤ projectEnd.");
  }
  if (!Number.isInteger(periodMonths) || periodMonths < 1) problems.push("ZOR_SCHEDULE: periodMonths musí být ≥ 1.");

  // Organizace
  if (!ORGANIZATION.logo.src.startsWith("/") || ORGANIZATION.logo.src !== `/${ORGANIZATION.logo.file}`) {
    problems.push("ORGANIZATION.logo: src musí být '/' + file (soubor v adresáři public/).");
  }
  if (!ORGANIZATION.logoIcon.src.startsWith("/")) {
    problems.push("ORGANIZATION.logoIcon: src musí začínat '/' (soubor v adresáři public/).");
  }
  for (const [name, value] of Object.entries(ORGANIZATION.colors)) {
    if (!/^#[0-9a-fA-F]{6}$/.test(value)) problems.push(`ORGANIZATION.colors.${name} musí být barva ve tvaru #RRGGBB.`);
  }
  for (const [name, url] of [
    ["baseUrl", ORGANIZATION.baseUrl],
    ["website", ORGANIZATION.website],
    ["gdprPolicyUrl", ORGANIZATION.gdprPolicyUrl],
  ] as const) {
    if (!/^https?:\/\//.test(url)) problems.push(`ORGANIZATION.${name} musí být URL začínající http(s)://.`);
  }

  return problems;
}

export function assertValidConfig(): void {
  const problems = validateConfig();
  if (problems.length) {
    throw new Error(
      `Chybná konfigurace AMOS (src/config/):\n- ${problems.join("\n- ")}`
    );
  }
}
