/**
 * Porovná, jak různé modely rozpoznají stejnou smlouvu.
 *
 *   npm run porovnej -- vzorky/generali.txt vzorky/generali.json [model ...]
 *
 * První soubor je anonymizovaný text (tlačítko "Stáhnout text" v kroku 2),
 * druhý zkontrolovaný správný výsledek (tlačítko "Stáhnout jako JSON" v kroku 3).
 */
import { readFileSync } from "node:fs";
import { porovnej } from "../src/zivotni/porovnani";
import { nactiSmlouvu } from "../src/zivotni/schema";
import { rozpoznej } from "../server/extract";

/** Ceny v USD za milion tokenů (vstup, výstup), stav k listopadu 2026. */
const CENY: Record<string, [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};

const [souborTextu, souborVzoru, ...zadane] = process.argv.slice(2);
if (!souborTextu || !souborVzoru) {
  console.error("Použití: npm run porovnej -- <text.txt> <spravne.json> [model ...]");
  process.exit(1);
}
const modely = zadane.length ? zadane : Object.keys(CENY);
const text = readFileSync(souborTextu, "utf8");
const spravne = nactiSmlouvu(JSON.parse(readFileSync(souborVzoru, "utf8")));
const polozek = spravne.osoby.reduce((s, o) => s + o.pojisteni.length, 0);
console.log(`Vzor: ${spravne.osoby.length} osob, ${polozek} pojištění\n`);

for (const model of modely) {
  const start = Date.now();
  try {
    const r = await rozpoznej(text, model);
    const sekund = ((Date.now() - start) / 1000).toFixed(0);
    const cena = CENY[model]
      ? `, zhruba ${((r.vstupniTokeny * CENY[model][0] + r.vystupniTokeny * CENY[model][1]) / 1e6).toFixed(4)} USD`
      : "";
    console.log(`== ${model} (${sekund} s, ${r.vstupniTokeny} + ${r.vystupniTokeny} tokenů${cena})`);
    if (r.model !== model) console.log(`   odpověděl jiný model: ${r.model}`);
    if (!r.contract) {
      console.log("   model smlouvu nerozpoznal\n");
      continue;
    }
    const rozdily = porovnej(spravne, r.contract);
    console.log(rozdily.length ? rozdily.map((x) => `   ${x}`).join("\n") : "   bez rozdílu");
    console.log(`   rozdílů: ${rozdily.length}\n`);
  } catch (e) {
    console.log(`== ${model}: chyba ${e instanceof Error ? e.message : e}\n`);
  }
}
