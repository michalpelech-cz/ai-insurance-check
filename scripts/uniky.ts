/**
 * Přehled hlášení o chybách anonymizace: `npm run uniky`.
 * Vypíše, co a u které pojišťovny uniklo, od nejčastějšího.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TYPY_UDAJU, type TypUdaje } from "../src/jadro/uniky";

const soubor = join(process.env.UNIKY || "data/uniky", "hlaseni.jsonl");
if (!existsSync(soubor)) {
  console.log("Zatím žádná hlášení.");
  process.exit(0);
}
interface Radek {
  den: string;
  zdroj: string;
  typ: TypUdaje;
  tvar: string | null;
  popisek: string | null;
  radek: string | null;
  pojistovna: string | null;
  poznamka: string | null;
}
const radky = readFileSync(soubor, "utf8").split("\n").filter(Boolean).map((r) => JSON.parse(r) as Radek);
const skupiny = new Map<string, Radek[]>();
for (const r of radky) {
  const klic = [r.pojistovna ?? "neznámá pojišťovna", TYPY_UDAJU[r.typ], r.popisek ? `u „${r.popisek}“` : "bez popisku"].join(" · ");
  skupiny.set(klic, [...(skupiny.get(klic) ?? []), r]);
}
console.log(`${radky.length} hlášení, ${skupiny.size} různých míst\n`);
for (const [klic, s] of [...skupiny].sort((a, b) => b[1].length - a[1].length)) {
  const zdroje = [...new Set(s.map((r) => r.zdroj))].join(", ");
  console.log(`${s.length}× ${klic}  (${zdroje}; naposledy ${s.at(-1)!.den})`);
  for (const tvar of new Set(s.map((r) => r.tvar).filter(Boolean))) console.log(`     tvar:  ${tvar}`);
  for (const radek of new Set(s.map((r) => r.radek).filter(Boolean))) console.log(`     řádek: ${radek}`);
  for (const p of new Set(s.map((r) => r.poznamka).filter(Boolean))) console.log(`     pozn.: ${p}`);
}
