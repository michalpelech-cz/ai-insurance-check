/**
 * Vygeneruje statické stránky článků z docs/clanky do kořene projektu, odkud je sestaví Vite
 * stejně jako ostatní stránky. Vygenerované soubory se do repozitáře neukládají.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { nactiClanek } from "./clanek";
import { CLANKY } from "./nastaveni";
import { type Polozka, stranka404, strankaClanku, strankaVypisu } from "./stranky";

const SLOZKA = "docs/clanky";

/** Články v pořadí pro výpis. Každý soubor musí mít nastavení a naopak. */
export function nactiClanky(koren = "."): Polozka[] {
  const soubory = readdirSync(join(koren, SLOZKA))
    .filter((s) => s.endsWith(".md"))
    .map((s) => s.slice(0, -3));
  const chybi = soubory.filter((s) => !CLANKY.some((c) => c.slug === s));
  if (chybi.length) throw new Error(`Článek bez nastavení v scripts/clanky/nastaveni.ts: ${chybi.join(", ")}`);
  return CLANKY.map((n) => ({ ...nactiClanek(n.slug, readFileSync(join(koren, SLOZKA, `${n.slug}.md`), "utf8")), ...n }));
}

/** Zapíše stránky a vrátí jejich soubory (vstupy pro Vite). */
export function vygenerujClanky(koren = "."): string[] {
  const clanky = nactiClanky(koren);
  const stranky: [string, string][] = [
    ["pruvodce.html", strankaVypisu(clanky)],
    ["404.html", stranka404()],
    ...clanky.map((c): [string, string] => [`pruvodce/${c.slug}.html`, strankaClanku(c, dalsiPruvodci(c, clanky))]),
  ];
  mkdirSync(join(koren, "pruvodce"), { recursive: true });
  for (const [soubor, obsah] of stranky) writeFileSync(join(koren, soubor), obsah);
  return stranky.map(([soubor]) => soubor);
}

/** Blok „Další průvodce“: první tři ostatní a k nim ti, které má článek v nastavení navíc. */
export function dalsiPruvodci(c: Polozka, clanky: Polozka[]): Polozka[] {
  const ostatni = clanky.filter((x) => x.slug !== c.slug);
  const prvni = ostatni.slice(0, 3);
  return [...prvni, ...ostatni.filter((x) => c.navic?.includes(x.slug) && !prvni.includes(x))];
}
