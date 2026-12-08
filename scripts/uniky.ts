/**
 * Přehled hlášení o chybách anonymizace: `npm run uniky`.
 * Vypíše, co a u které pojišťovny uniklo, od nejčastějšího.
 */

import { nacti, zavri } from "../server/sklad";
import { PROBLEMY, type Problem, TYPY_UDAJU, type TypUdaje } from "../src/jadro/uniky";

interface Radek {
  den: string;
  zdroj: string;
  typ: TypUdaje | null;
  problem?: Problem | null;
  tvar: string | null;
  popisek: string | null;
  radek: string | null;
  pojistovna: string | null;
  poznamka?: string | null;
}
const radky = await nacti<Radek>("unik");
await zavri();
if (!radky.length) {
  console.log("Zatím žádná hlášení.");
  process.exit(0);
}
const skupiny = new Map<string, Radek[]>();
for (const r of radky) {
  const klic = [
    r.pojistovna ?? "neznámá pojišťovna",
    r.problem ? PROBLEMY[r.problem][0] : r.typ ? TYPY_UDAJU[r.typ] : "neuvedeno",
    r.popisek ? `u „${r.popisek}“` : "bez popisku",
  ].join(" · ");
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
