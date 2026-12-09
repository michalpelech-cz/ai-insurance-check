/**
 * Počítadlo průchodu kroky. Server si drží jen denní součty za každý krok,
 * bez cookies, bez adresy a bez vazby na člověka nebo smlouvu. Sdílí ho
 * prohlížeč i server.
 */
export const UDALOSTI = {
  uvod: "Otevřeli úvodní stránku",
  nahrani: "Nahráli smlouvu (krok 2)",
  odeslani: "Odeslali text do AI",
  prehled: "Viděli přehled plnění (krok 3)",
  dotaznik: "Otevřeli dotazník (krok 4)",
  vysledek: "Došli k výsledku (krok 5)",
  pdf: "Stáhli report v PDF",
  sken: "Nahráli sken nebo fotku (neumíme přečíst)",
  jiny_format: "Nahráli jiný soubor než PDF",
  jiny_dokument: "Nahráli PDF, které nevypadá jako smlouva životního pojištění",
  ukazka: "Spustili ukázkovou smlouvu",
  podezrely_text: "Nahráli PDF s textem, který vypadá jako pokyny pro AI",
} as const;
export type Udalost = keyof typeof UDALOSTI;

const odeslane = new Set<Udalost>();

/** Nová smlouva je nová kontrola: její kroky se počítají znovu. Otevření úvodní stránky zůstává započítané jednou. */
export function novaKontrola() {
  for (const u of odeslane) if (u !== "uvod") odeslane.delete(u);
}

/** Započítá krok nejvýš jednou za kontrolu jedné smlouvy. Měření nesmí kontrolu zdržet ani rozbít. */
export function zaznamenej(udalost: Udalost) {
  if (import.meta.env?.DEV || odeslane.has(udalost)) return;
  odeslane.add(udalost);
  fetch("/api/krok", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ krok: udalost }),
    keepalive: true,
  }).catch(() => {});
}
