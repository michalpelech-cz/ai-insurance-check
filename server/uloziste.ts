/**
 * Ukládání přehledů z pojistných podmínek, které nahráli uživatelé. Ukládá se
 * jen přehled vytvořený modelem (výluky, čekací doby), nikdy text dokumentu
 * ani nic o uživateli. Soubory čekají ve složce na ruční kontrolu; po ní se
 * přesunou do data/produkty/, odkud je aplikace nabízí všem.
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { naZaznam, type Podminky } from "../src/zivotni/podminky";

const SLOZKA = process.env.PODMINKY_KE_SCHVALENI || "data/ke-schvaleni";

/** Vrátí true, když se přehled uložil. Chyba úložiště nesmí shodit odpověď uživateli. */
export async function ulozKeSchvaleni(podminky: Podminky, text: string): Promise<boolean> {
  const zaznam = naZaznam(podminky);
  // Bez pojišťovny a výrazného názvu produktu by záznam nešel spárovat se smlouvou.
  if (!zaznam.shoda.pojistovna.length) return false;
  const otisk = createHash("sha256").update(text).digest("hex").slice(0, 12);
  const nazev = `${zaznam.shoda.pojistovna[0]}-${zaznam.shoda.produkt[0]}`.replace(/[^a-z0-9]+/g, "-").slice(0, 60);
  try {
    await mkdir(SLOZKA, { recursive: true });
    await writeFile(
      join(SLOZKA, `${nazev}-${otisk}.json`),
      JSON.stringify(
        {
          ...zaznam,
          overeno: null,
          zdroj: "Pojistné podmínky nahrané uživatelem, přehled vytvořila AI",
          ulozeno: new Date().toISOString().slice(0, 10),
        },
        null,
        2,
      ),
    );
    return true;
  } catch {
    return false;
  }
}
