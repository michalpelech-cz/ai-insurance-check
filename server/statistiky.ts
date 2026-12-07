/**
 * Ukládání anonymních souhrnů kontrol pro statistiky. Uloží se jen pole, která
 * projdou schématem (zaokrouhlené částky a pásma), s měsícem místo data a bez
 * adresy IP nebo jiné vazby na uživatele.
 */
import { StatistikaSchema } from "../src/zivotni/statistika";
import { uloz } from "./sklad";

export async function ulozStatistiku(telo: unknown): Promise<boolean> {
  const zaznam = StatistikaSchema.safeParse(telo);
  if (!zaznam.success) return false;
  await uloz("statistika", [zaznam.data]);
  return true;
}
