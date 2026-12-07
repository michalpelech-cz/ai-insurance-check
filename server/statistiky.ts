/**
 * Ukládání anonymních souhrnů kontrol pro statistiky. Uloží se jen pole, která
 * projdou schématem (zaokrouhlené částky a pásma), s měsícem místo data a bez
 * adresy IP nebo jiné vazby na uživatele.
 */
import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { StatistikaSchema } from "../src/zivotni/statistika";

const SLOZKA = process.env.STATISTIKY || "data/statistiky";

export async function ulozStatistiku(telo: unknown): Promise<boolean> {
  const zaznam = StatistikaSchema.safeParse(telo);
  if (!zaznam.success) return false;
  await mkdir(SLOZKA, { recursive: true });
  await appendFile(join(SLOZKA, "kontroly.jsonl"), `${JSON.stringify(zaznam.data)}\n`);
  return true;
}
