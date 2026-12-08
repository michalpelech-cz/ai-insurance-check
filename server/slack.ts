/**
 * Krátké zprávy provozovateli do Slacku. Zapne se jen s proměnnou SLACK_WEBHOOK
 * (adresa příchozího webhooku). Zprávy obsahují jen název události a počty,
 * nikdy adresu IP, text smlouvy ani nic o konkrétním člověku.
 */
const WEBHOOK = process.env.SLACK_WEBHOOK;
/** Kroky, o kterých se má dát vědět; výchozí je nahrání smlouvy. Prázdná hodnota oznámení kroků vypne. */
export const OZNAMOVANE_KROKY = new Set((process.env.SLACK_KROKY ?? "nahrani").split(",").map((x) => x.trim()));
/** Nejvýš tolik zpráv za hodinu, aby nápor návštěv nebo robot kanál nezahltil. */
const STROP_ZPRAV = 30;
const HODINA = 3_600_000;

let odeslane: number[] = [];
const naposledy = new Map<string, number>();

/**
 * Pošle zprávu a na nic nečeká; chyba Slacku nesmí nic zdržet ani shodit.
 * S `klic` se stejná zpráva pošle nejvýš jednou za `odstup` milisekund.
 */
export function oznam(text: string, klic?: string, odstup = HODINA, ted = Date.now()): void {
  if (!WEBHOOK) return;
  if (klic) {
    if (ted - (naposledy.get(klic) ?? -Infinity) < odstup) return;
    naposledy.set(klic, ted);
  }
  odeslane = odeslane.filter((t) => ted - t < HODINA);
  if (odeslane.length >= STROP_ZPRAV) return;
  odeslane.push(ted);
  const konec = odeslane.length === STROP_ZPRAV ? "\n(Další zprávy v této hodině už neposílám.)" : "";
  fetch(WEBHOOK, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: text + konec }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => {});
}
