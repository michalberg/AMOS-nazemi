import { z } from "zod";
import { EVENT_TYPES, OUTPUT_SERIES_TYPES, type AgeCategory, type BulkRow, type EventType, type OutputSeriesType } from "./types";

export const ageTargetGroupSchema = z.enum([
  "mladez",
  "produktivni-vek",
  "seniori",
  "vsechny-kategorie",
]);

// Dosah/interakce po platformách (SDP RgŠ30) – přichází z formuláře jako JSON string.
const reachEntrySchema = z.object({
  platform: z.string().trim().min(1).max(100),
  count: z.coerce.number().int().min(0),
});

const reachFieldSchema = z
  .string()
  .optional()
  .transform((raw, ctx) => {
    if (!raw) return [];
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Neplatný formát dosahu." });
      return z.NEVER;
    }
    const result = z.array(reachEntrySchema).safeParse(parsed);
    if (!result.success) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Neplatný formát dosahu." });
      return z.NEVER;
    }
    return result.data;
  });

// URL jen s protokolem http(s) – zod .url() propustí i javascript: a podobné,
// a odkazy se zobrazují na veřejných stránkách.
const httpUrl = (msg: string) =>
  z
    .string()
    .trim()
    .url(msg)
    .refine((u) => /^https?:\/\//i.test(u), msg);

export const ageCategorySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

const nameField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Vyplňte ${label}.`)
    .max(100, `${label[0].toUpperCase()}${label.slice(1)} je příliš dlouhé.`)
    .regex(/^[^\r\n]+$/, "Pole obsahuje neplatné znaky.");

export const registrationSchema = z.object({
  firstName: nameField("jméno"),
  lastName: nameField("příjmení"),
  email: z.string().trim().email("Zadejte platný e-mail.").max(254, "E-mail je příliš dlouhý."),
  aboutYou: z.string().trim().max(2000, "Text je příliš dlouhý.").optional(),
  ageCategory: ageCategorySchema,
  newsletterConsent: z.boolean(),
  utm: z
    .object({
      source: z.string().optional(),
      medium: z.string().optional(),
      campaign: z.string().optional(),
      term: z.string().optional(),
      content: z.string().optional(),
    })
    .optional(),
});

export const eventSchema = z.object({
  name: z.string().trim().min(1, "Vyplňte název akce."),
  // Typy akcí jsou z config/projekt.ts (nelze použít z.enum – seznam může být libovolný).
  eventType: z
    .string()
    .refine((v): v is EventType => (EVENT_TYPES as string[]).includes(v), "Vyberte typ akce."),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Slug smí obsahovat jen malá písmena, číslice a pomlčky."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Neplatné datum."),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Neplatné datum konce.")
    .optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Neplatný čas začátku."),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional()
    .or(z.literal("")),
  location: z.string().trim().min(1, "Vyplňte místo konání."),
  isOnline: z.boolean(),
  isOpjak: z.boolean(),
  descriptionHtml: z.string(),
  lecturers: z.string().optional(),
  moreInfoUrl: httpUrl("Neplatná URL.").optional().or(z.literal("")),
  recordingUrl: httpUrl("Neplatná URL.").optional().or(z.literal("")),
  seriesRun: z.coerce.number().int().min(1).optional(),
  signedCount: z.coerce
    .number({ invalid_type_error: "Zadejte počet podpisů číslem." })
    .int()
    .min(0, "Počet nesmí být záporný.")
    .optional(),
  ageTargetGroup: ageTargetGroupSchema,
  capacity: z.coerce.number().int().min(1, "Kapacita musí být alespoň 1."),
  registrationClosed: z.boolean(),
  substitutesOnly: z.boolean(),
  registrationDeadline: z.string().optional().or(z.literal("")),
  ogImageUrl: httpUrl("Neplatná URL.").optional().or(z.literal("")),
  confirmationEmailText: z.string().min(1),
  substituteEmailText: z.string().min(1),
});

export type EventFormValues = z.infer<typeof eventSchema>;

// Datum konce vícedenní akce nesmí být před začátkem.
export const eventSchemaRefined = eventSchema.refine((v) => !v.endDate || v.endDate >= v.date, {
  message: "Datum konce musí být stejné nebo pozdější než datum začátku.",
  path: ["endDate"],
});

export const outputItemSchema = z.object({
  seriesType: z
    .string()
    .refine(
      (v): v is OutputSeriesType => (OUTPUT_SERIES_TYPES as string[]).includes(v),
      "Vyberte typ výstupu."
    ),
  title: z.string().trim().min(1, "Vyplňte název."),
  description: z.string().trim().min(1, "Vyplňte popis."),
  url: httpUrl("Zadejte platnou URL."),
  author: z.string().trim().min(1, "Vyplňte autora/autory."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Neplatné datum."),
  ageTargetGroup: ageTargetGroupSchema,
  reach: reachFieldSchema,
  durationMinutes: z.coerce
    .number({ invalid_type_error: "Zadejte délku v minutách." })
    .int()
    .min(1, "Délka musí být alespoň 1 minuta.")
    .optional(),
});

const scale = z.coerce.number().int().min(1).max(5);

export const feedbackSchema = z.object({
  q1: scale,
  q2: scale,
  q3: scale,
  q4: scale,
  q5: z.string().trim().max(5000, "Text je příliš dlouhý.").optional(),
  q6: z.string().trim().max(5000, "Text je příliš dlouhý.").optional(),
  email: z.string().trim().email("Zadejte platný e-mail.").max(254).optional().or(z.literal("")),
  newsletterConsent: z.boolean(),
});

/**
 * Parsuje textarea hromadného importu.
 * Řádek: "Jméno, Příjmení, email, věk(1/2/3)" nebo bez emailu
 * "Jméno, Příjmení, věk(1/2/3)" (např. prezenční listina z offline akce).
 * Vrací úspěšně rozparsované řádky a chyby s číslem řádku.
 */
export function parseBulkRows(text: string): {
  rows: BulkRow[];
  errors: { line: number; message: string }[];
} {
  const rows: BulkRow[] = [];
  const errors: { line: number; message: string }[] = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line) return;
    const parts = line.split(/[,;\t]/).map((p) => p.trim());
    if (parts.length < 3 || parts.length > 4) {
      errors.push({
        line: idx + 1,
        message: "Očekávám 3 položky (jméno, příjmení, věk) nebo 4 (jméno, příjmení, e-mail, věk).",
      });
      return;
    }
    const [firstName, lastName, email, ageRaw] =
      parts.length === 4 ? parts : [parts[0], parts[1], "", parts[2]];
    const age = parseInt(ageRaw, 10);
    if (!firstName || !lastName) {
      errors.push({ line: idx + 1, message: "Chybí jméno nebo příjmení." });
      return;
    }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      errors.push({ line: idx + 1, message: `Neplatný e-mail: ${email}` });
      return;
    }
    if (![1, 2, 3].includes(age)) {
      errors.push({ line: idx + 1, message: "Věk musí být 1, 2 nebo 3." });
      return;
    }
    rows.push({ firstName, lastName, email, ageCategory: age as AgeCategory });
  });

  return { rows, errors };
}
