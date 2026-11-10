import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { notifySlack } from "./slack";
import { ORGANIZATION } from "@/config/organizace";

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (transporter) return transporter;
  const port = parseInt(process.env.SMTP_PORT ?? "465", 10);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465, // 465 = SSL, 587 = STARTTLS
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  return transporter;
}

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

interface SmtpError {
  code?: string;
  responseCode?: number;
  message?: string;
}

/** Chyba přihlášení k SMTP (neplatné/zrušené heslo aplikace apod.). Opakování nepomůže. */
export function isEmailAuthError(err: unknown): boolean {
  const e = err as SmtpError;
  return e?.code === "EAUTH" || e?.responseCode === 535 || e?.responseCode === 534;
}

/** Dočasné chyby (síť, přetížení serveru, 4xx), u kterých má smysl to zkusit znovu. */
function isTransientError(err: unknown): boolean {
  const e = err as SmtpError;
  if (e?.responseCode && e.responseCode >= 400 && e.responseCode < 500) return true;
  return ["ETIMEDOUT", "ECONNECTION", "ESOCKET", "ECONNRESET", "EDNS"].includes(e?.code ?? "");
}

// Upozornění na Slack posíláme nejvýš jednou za 30 minut, aby hromadné odeslání
// se selháním každého e-mailu nezahltilo kanál.
const ALERT_INTERVAL_MS = 30 * 60 * 1000;
let lastAlertAt = 0;

async function alertEmailFailure(err: unknown, to: string): Promise<void> {
  const now = Date.now();
  if (now - lastAlertAt < ALERT_INTERVAL_MS) return;
  lastAlertAt = now;
  const e = err as SmtpError;
  const detail = (e?.message ?? String(err)).split("\n")[0].slice(0, 300);
  const text = isEmailAuthError(err)
    ? `:rotating_light: *E-maily z přihlašovacího systému se neodesílají.* Přihlášení k SMTP ` +
      `(${process.env.SMTP_USER}) bylo odmítnuto – heslo aplikace je pravděpodobně zrušené. ` +
      `Vytvořte nové heslo aplikace, uložte ho do secretu SMTP_PASS a spusťte nový rollout.\n` +
      `Chyba: ${detail}`
    : `:warning: Odeslání e-mailu na ${to} selhalo i po opakování.\nChyba: ${detail}`;
  await notifySlack(text);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function sendEmail({ to, subject, text, html }: SendEmailInput): Promise<void> {
  const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;
  const delays = [1_000, 4_000]; // až 2 opakování u dočasných chyb
  for (let attempt = 0; ; attempt++) {
    try {
      await getTransporter().sendMail({
        from,
        to,
        subject,
        text,
        html: html ?? textToHtml(text),
      });
      return;
    } catch (err) {
      if (attempt < delays.length && isTransientError(err)) {
        await sleep(delays[attempt]);
        continue;
      }
      await alertEmailFailure(err, to);
      throw err;
    }
  }
}

/** Ověří přihlášení k SMTP serveru bez odeslání e-mailu. */
export async function verifyEmailSetup(): Promise<void> {
  await getTransporter().verify();
}

export interface BulkSendResult {
  sent: number;
  failed: string[];
  /** Vyplněno, pokud bylo odesílání přerušeno kvůli chybě přihlášení. */
  authError?: string;
}

/**
 * Odešle e-maily postupně všem příjemcům. Při chybě přihlášení k SMTP skončí
 * hned (další pokusy by stejně selhaly) a zbylé adresy vrátí jako neodeslané.
 */
export async function sendEmailsSequentially(
  messages: SendEmailInput[],
  logLabel: string
): Promise<BulkSendResult> {
  let sent = 0;
  const failed: string[] = [];
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    try {
      await sendEmail(m);
      sent++;
    } catch (err) {
      console.error(`${logLabel} selhal pro`, m.to, err);
      if (isEmailAuthError(err)) {
        failed.push(...messages.slice(i).map((x) => x.to));
        return {
          sent,
          failed,
          authError:
            "Přihlášení k odesílací e-mailové schránce selhalo (neplatné heslo aplikace), " +
            "odesílání bylo proto zastaveno. Je potřeba obnovit heslo v nastavení systému.",
        };
      }
      failed.push(m.to);
    }
  }
  return { sent, failed };
}

/** Jednoduchý převod prostého textu na HTML (zachová odstavce/odřádkování). */
export function textToHtml(text: string): string {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const body = escaped.replace(/\n/g, "<br />");
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:${ORGANIZATION.colors.ink};line-height:1.5">${body}</div>`;
}
