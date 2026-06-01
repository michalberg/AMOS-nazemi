import "server-only";

export interface EcomailSubscriber {
  email: string;
  firstName: string;
  lastName: string;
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
            name: sub.firstName,
            surname: sub.lastName,
          },
          trigger_autoresponders: true,
          update_existing: true,
          // Člověk teď aktivně zaškrtl souhlas → pokud byl dříve odhlášený,
          // znovu ho přihlásíme (respektujeme jeho nový souhlas).
          resubscribe: true,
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
