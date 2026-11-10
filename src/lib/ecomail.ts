import "server-only";

export interface EcomailSubscriber {
  email: string;
  firstName: string;
  lastName: string;
}

/** Newsletter je zapnutý, jen když je nastavený Ecomail (jinak se souhlas na formulářích nenabízí). */
export function newsletterEnabled(): boolean {
  return !!(process.env.ECOMAIL_API_KEY && process.env.ECOMAIL_LIST_ID);
}

/**
 * Přidá odběratele do seznamu Ecomail.
 * Vrací true při úspěchu. Chyby loguje a vrací false (nesmí shodit přihlášení).
 * API dokumentace: https://ecomailappapi.docs.apiary.io/
 */
export async function subscribeToEcomail(sub: EcomailSubscriber): Promise<boolean> {
  const apiKey = process.env.ECOMAIL_API_KEY;
  const listId = process.env.ECOMAIL_LIST_ID;
  if (!apiKey || !listId) {
    console.warn("Ecomail není nakonfigurován – přeskakuji.");
    return false;
  }
  try {
    const res = await fetch(
      `https://api2.ecomailapp.cz/lists/${listId}/subscribe`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          key: apiKey,
        },
        body: JSON.stringify({
          subscriber_data: {
            email: sub.email,
            // Prázdné jméno neposíláme, aby nepřepsalo jméno existujícího odběratele.
            ...(sub.firstName ? { name: sub.firstName } : {}),
            ...(sub.lastName ? { surname: sub.lastName } : {}),
          },
          trigger_autoresponders: true,
          update_existing: true,
          // Kdo se dřív z newsletteru odhlásil, toho znovu nepřihlašujeme:
          // formulář může vyplnit kdokoli s cizí adresou (bez double opt-in).
          resubscribe: false,
        }),
      }
    );
    if (!res.ok) {
      console.error("Ecomail subscribe selhal:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("Ecomail subscribe chyba:", err);
    return false;
  }
}
