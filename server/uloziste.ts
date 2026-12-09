/**
 * Ukládání přehledů z pojistných podmínek, které nahráli uživatelé. Ukládá se
 * jen přehled vytvořený modelem (výluky, čekací doby), nikdy text dokumentu
 * ani nic o uživateli. Soubory čekají ve složce na ruční kontrolu; po ní se
 * přesunou do data/produkty/, odkud je aplikace nabízí všem.
 */
import { createHash } from "node:crypto";
import { naZaznam, type Podminky } from "../src/zivotni/podminky";
import { uloz } from "./sklad";

/** Vrátí true, když se přehled uložil. Chyba úložiště nesmí shodit odpověď uživateli. */
/** `podezrele` říká, že text obsahoval obraty mířené na AI; při schvalování je potřeba přehled porovnat s originálem obzvlášť pečlivě. */
export async function ulozKeSchvaleni(podminky: Podminky, text: string, podezrele = false): Promise<boolean> {
  const zaznam = naZaznam(podminky);
  // Bez pojišťovny a výrazného názvu produktu by záznam nešel spárovat se smlouvou.
  if (!zaznam.shoda.pojistovna.length) return false;
  const otisk = createHash("sha256").update(text).digest("hex").slice(0, 12);
  const nazev = `${zaznam.shoda.pojistovna[0]}-${zaznam.shoda.produkt[0]}`.replace(/[^a-z0-9]+/g, "-").slice(0, 60);
  try {
    await uloz(
      "podminky",
      [
        {
          ...zaznam,
          overeno: null,
          ...(podezrele ? { pozor: "Dokument obsahoval text, který vypadá jako pokyny pro AI. Před schválením porovnejte každou větu s originálem." } : {}),
          zdroj: "Pojistné podmínky nahrané uživatelem, přehled vytvořila AI",
          ulozeno: new Date().toISOString().slice(0, 10),
        },
      ],
      `${nazev}-${otisk}`,
    );
    return true;
  } catch {
    return false;
  }
}
