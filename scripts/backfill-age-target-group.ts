/**
 * HISTORICKÁ MIGRACE – pro nové nasazení není potřeba (nové akce a výstupy
 * pole ageTargetGroup mají od založení).
 *
 * Jednorázový backfill SDP OPJAK_RgŠ29 (cílová věková skupina) u existujících
 * akcí a výstupů, kterým ještě chybí pole ageTargetGroup.
 *
 * U akcí: odvodí se z reálného věkového složení účastníků (aktivní registrace,
 * status "participant"). Pokud jedna věková kategorie tvoří >= AGE_MAJORITY_THRESHOLD
 * účastníků, použije se odpovídající hodnota (Mládež/Produktivní věk/Senioři),
 * jinak "Všechny kategorie věku". Akce bez účastníků dostanou výchozí hodnotu
 * výstupu (defaultAgeTargetGroup v src/config/projekt.ts).
 *
 * U výstupů (podcast/video/grafický explainer) účastníci nejsou k dispozici –
 * vždy "Všechny kategorie věku".
 *
 * Spuštění (dry-run, nic nezapíše, jen vypíše, co by se změnilo):
 *   npx tsx scripts/backfill-age-target-group.ts
 * Ostré spuštění (zapíše do produkční Firestore databáze):
 *   npx tsx scripts/backfill-age-target-group.ts --apply
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

// tsx spouští skript mimo Next.js, takže .env.local se samo nenačte – natáhneme ho ručně.
function loadEnvLocal() {
  const path = resolve(__dirname, "..", ".env.local");
  if (!existsSync(path)) return;
  for (const rawLine of readFileSync(path, "utf-8").split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}
loadEnvLocal();

// Přímá inicializace Firebase Admin SDK bez wrapperu src/lib/firebaseAdmin.ts –
// ten importuje "server-only", což je jen interní alias Next.js buildu a mimo
// něj (tento skript běží přes obyčejný tsx/node) není k nalezení.
async function getAdminDb() {
  const { cert, getApp, getApps, initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  const app = getApps().length
    ? getApp()
    : projectId && clientEmail && privateKey
      ? initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) })
      : initializeApp();

  const db = getFirestore(app);
  db.settings({ ignoreUndefinedProperties: true, preferRest: true });
  return db;
}

async function main() {
  const adminDb = await getAdminDb();
  const { ZPP_OUTPUTS } = await import("../src/config/projekt");
  const DEFAULT_AGE_TARGET_GROUP: Record<string, "mladez" | "produktivni-vek" | "seniori" | "vsechny-kategorie"> = Object.fromEntries(
    ZPP_OUTPUTS.map((o) => [o.id, o.defaultAgeTargetGroup])
  );
  const applyChanges = process.argv.includes("--apply");

  const AGE_MAJORITY_THRESHOLD = 0.7;

  type AgeTargetGroup = "mladez" | "produktivni-vek" | "seniori" | "vsechny-kategorie";
  const AGE_CATEGORY_TO_GROUP: Record<number, AgeTargetGroup> = {
    1: "mladez",
    2: "produktivni-vek",
    3: "seniori",
  };

  console.log(applyChanges ? "OSTRÝ BĚH – zapisuje do Firestore\n" : "DRY-RUN – nic se nezapíše\n");

  const [eventsSnap, regsSnap, outputsSnap] = await Promise.all([
    adminDb.collection("events").get(),
    adminDb.collection("registrations").get(),
    adminDb.collection("outputItems").get(),
  ]);

  const regsByEvent = new Map<string, { ageCategory: number; status: string }[]>();
  for (const doc of regsSnap.docs) {
    const d = doc.data();
    const list = regsByEvent.get(d.eventId) ?? [];
    list.push({ ageCategory: d.ageCategory, status: d.status });
    regsByEvent.set(d.eventId, list);
  }

  let eventsChanged = 0;
  let eventsSkipped = 0;

  console.log("=== Akce ===");
  for (const doc of eventsSnap.docs) {
    const e = doc.data();
    if (e.ageTargetGroup) {
      eventsSkipped++;
      continue;
    }

    const regs = (regsByEvent.get(doc.id) ?? []).filter((r) => r.status === "participant");
    const counts = new Map<number, number>();
    for (const r of regs) counts.set(r.ageCategory, (counts.get(r.ageCategory) ?? 0) + 1);

    let value: AgeTargetGroup;
    let reason: string;

    if (regs.length === 0) {
      value = DEFAULT_AGE_TARGET_GROUP[e.eventType as keyof typeof DEFAULT_AGE_TARGET_GROUP] ?? "vsechny-kategorie";
      reason = `bez účastníků, výchozí dle typu akce`;
    } else {
      const [topCategory, topCount] =
        Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0] ?? [];
      const share = topCount / regs.length;
      if (topCategory !== undefined && share >= AGE_MAJORITY_THRESHOLD) {
        value = AGE_CATEGORY_TO_GROUP[topCategory];
        reason = `${Math.round(share * 100)} % účastníků v kategorii ${topCategory} (z ${regs.length})`;
      } else {
        value = "vsechny-kategorie";
        reason = `smíšené složení účastníků (z ${regs.length})`;
      }
    }

    console.log(`- ${e.name ?? doc.id} [${e.eventType}] → ${value}  (${reason})`);
    eventsChanged++;

    if (applyChanges) {
      await adminDb.collection("events").doc(doc.id).update({ ageTargetGroup: value });
    }
  }

  console.log(`\nAkce: ${eventsChanged} ke změně, ${eventsSkipped} už mělo vyplněno.\n`);

  let outputsChanged = 0;
  let outputsSkipped = 0;

  console.log("=== Výstupy ===");
  for (const doc of outputsSnap.docs) {
    const o = doc.data();
    if (o.ageTargetGroup) {
      outputsSkipped++;
      continue;
    }
    const value: AgeTargetGroup = "vsechny-kategorie";
    console.log(`- ${o.title ?? doc.id} [${o.seriesType}] → ${value}`);
    outputsChanged++;

    if (applyChanges) {
      await adminDb.collection("outputItems").doc(doc.id).update({ ageTargetGroup: value });
    }
  }

  console.log(`\nVýstupy: ${outputsChanged} ke změně, ${outputsSkipped} už mělo vyplněno.\n`);

  if (!applyChanges && eventsChanged + outputsChanged > 0) {
    console.log("Toto byl jen náhled. Pro skutečný zápis spusťte se stejnou volbou a přidejte --apply.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
