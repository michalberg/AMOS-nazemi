import "server-only";

/** Pošle zprávu na Slack přes incoming webhook. Chyby loguje, ale nevyhazuje. */
export async function notifySlack(text: string): Promise<void> {
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch (err) {
    console.error("Slack notifikace selhala:", err);
  }
}

// Slack mrkdwn: <…> jsou odkazy a zmínky (<!channel>), proto se text
// z formulářů (jména, e-maily, poznámky) musí escapovat.
export function slackEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
