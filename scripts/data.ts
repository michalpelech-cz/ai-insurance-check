/**
 * Práce s nasbíranými daty (z databáze, nebo ze souborů, když DATABASE_URL není nastavená):
 *
 *   npm run data -- export statistika > kontroly.jsonl    záznamy jednoho druhu, jeden JSON na řádek
 *   npm run data -- podminky                               přehledy podmínek uloží do data/ke-schvaleni/ ke kontrole
 *   npm run data -- smaz-email nekdo@example.com           smaže e-mail na žádost člověka
 *   npm run data -- pocty                                  kolik je čeho
 *   npm run data -- kroky [dní]                            kolik lidí došlo ke kterému kroku (výchozí 14 dní)
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { DRUHY, type Druh, nacti, nactiKroky, smazEmail, zavri } from "../server/sklad";
import { UDALOSTI } from "../src/jadro/mereni";

const [prikaz, parametr] = process.argv.slice(2);
const jeDruh = (x: string | undefined): x is Druh => (DRUHY as readonly string[]).includes(x ?? "");

if (prikaz === "export" && jeDruh(parametr)) {
  for (const z of await nacti(parametr)) console.log(JSON.stringify(z));
} else if (prikaz === "podminky") {
  const slozka = process.env.PODMINKY_KE_SCHVALENI || "data/ke-schvaleni";
  await mkdir(slozka, { recursive: true });
  const vse = await nacti<{ shoda?: { pojistovna?: string[]; produkt?: string[] }; verze?: string | null }>("podminky");
  for (const [i, z] of vse.entries()) {
    const nazev = [z.shoda?.pojistovna?.[0], z.shoda?.produkt?.[0], z.verze, i + 1]
      .filter(Boolean)
      .join("-")
      .replace(/[^a-z0-9]+/gi, "-");
    await writeFile(join(slozka, `${nazev}.json`), JSON.stringify(z, null, 2));
  }
  console.log(`Uloženo ${vse.length} přehledů do ${slozka}/`);
} else if (prikaz === "smaz-email" && parametr) {
  console.log(`Smazáno záznamů: ${await smazEmail(parametr)}`);
} else if (prikaz === "pocty") {
  for (const d of DRUHY) console.log(`${d}: ${(await nacti(d)).length}`);
} else if (prikaz === "kroky") {
  const dni = Math.max(1, Number(parametr) || 14);
  const vse = await nactiKroky();
  const dny = [...new Set(vse.map((z) => z.den))].sort().slice(-dni);
  const pocet = (den: string, krok: string) => vse.find((z) => z.den === den && z.krok === krok)?.pocet ?? 0;
  const kroky = Object.keys(UDALOSTI);
  console.log(["den".padEnd(10), ...kroky.map((k) => k.padStart(11))].join(" "));
  for (const den of dny) console.log([den, ...kroky.map((k) => String(pocet(den, k)).padStart(11))].join(" "));
  const soucet = (krok: string) => dny.reduce((s, den) => s + pocet(den, krok), 0);
  console.log(["celkem".padEnd(10), ...kroky.map((k) => String(soucet(k)).padStart(11))].join(" "));
  console.log("\nZ těch, kdo otevřeli úvod:");
  const uvod = soucet("uvod");
  for (const [k, popis] of Object.entries(UDALOSTI)) {
    console.log(`  ${popis}: ${soucet(k)}${uvod && k !== "uvod" ? ` (${Math.round((soucet(k) / uvod) * 100)} %)` : ""}`);
  }
} else {
  console.log(`Použití: npm run data -- export <${DRUHY.join("|")}> | podminky | smaz-email <adresa> | pocty | kroky [dní]`);
}
await zavri();
