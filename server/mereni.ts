/**
 * Počítadlo průchodu kroky: ke každému dni a kroku jedno číslo. Neukládá se
 * adresa, čas ani nic, podle čeho by šel poznat jednotlivý člověk.
 */
import { UDALOSTI } from "../src/jadro/mereni";
import { prictiKrok } from "./sklad";

/** Dnešní datum v českém čase ve tvaru RRRR-MM-DD. */
export const dnes = (ted = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague" }).format(ted);

export async function ulozKrok(telo: unknown): Promise<boolean> {
  const krok = (telo as { krok?: unknown } | null)?.krok;
  if (typeof krok !== "string" || !Object.hasOwn(UDALOSTI, krok)) return false;
  await prictiKrok(dnes(), krok);
  return true;
}
