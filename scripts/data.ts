/**
 * Práce s nasbíranými daty (z databáze, nebo ze souborů, když DATABASE_URL není nastavená):
 *
 *   npm run data -- export statistika > kontroly.jsonl    záznamy jednoho druhu, jeden JSON na řádek
 *   npm run data -- podminky                               přehledy podmínek uloží do data/ke-schvaleni/ ke kontrole
 *   npm run data -- smaz-email nekdo@example.com           smaže e-mail na žádost člověka
 *   npm run data -- pocty                                  kolik je čeho
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { DRUHY, nacti, smazEmail, zavri, type Druh } from "../server/sklad";

const [prikaz, parametr] = process.argv.slice(2);
const jeDruh = (x: string | undefined): x is Druh => (DRUHY as readonly string[]).includes(x ?? "");

if (prikaz === "export" && jeDruh(parametr)) {
  for (const z of await nacti(parametr)) console.log(JSON.stringify(z));
} else if (prikaz === "podminky") {
  const slozka = process.env.PODMINKY_KE_SCHVALENI || "data/ke-schvaleni";
  await mkdir(slozka, { recursive: true });
  const vse = await nacti<{ shoda?: { pojistovna?: string[]; produkt?: string[] }; verze?: string | null }>("podminky");
  for (const [i, z] of vse.entries()) {
    const nazev = [z.shoda?.pojistovna?.[0], z.shoda?.produkt?.[0], z.verze, i + 1].filter(Boolean).join("-").replace(/[^a-z0-9]+/gi, "-");
    await writeFile(join(slozka, `${nazev}.json`), JSON.stringify(z, null, 2));
  }
  console.log(`Uloženo ${vse.length} přehledů do ${slozka}/`);
} else if (prikaz === "smaz-email" && parametr) {
  console.log(`Smazáno záznamů: ${await smazEmail(parametr)}`);
} else if (prikaz === "pocty") {
  for (const d of DRUHY) console.log(`${d}: ${(await nacti(d)).length}`);
} else {
  console.log(`Použití: npm run data -- export <${DRUHY.join("|")}> | podminky | smaz-email <adresa> | pocty`);
}
await zavri();
