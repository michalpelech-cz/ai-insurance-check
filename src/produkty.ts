import type { Contract, Coverage } from "./schema";

/** Záznam databáze produktů (data/produkty/*.json). */
export interface ProductRecord {
  pojistovna: string;
  produkt: string;
  shoda: { pojistovna: string[]; produkt: string[] };
  verzePodminek: string[];
  obecne: Record<string, string>;
  pojisteni: Record<string, ProductSection | string[]>;
}

interface ProductSection {
  pojistnaUdalost?: string;
  cekaciDoba?: string;
  vyplata?: string;
  progrese?: string;
  maximalniDobaPlneni?: string;
  osvcBezNemocenske?: string;
  bonus?: string;
  podminky?: string;
  omezeni?: string[];
}

export interface ConditionNote {
  nadpis: string;
  dobre: string[];
  pozor: string[];
}

export interface ConditionsReport {
  produkt: string;
  verze: string;
  poznamky: ConditionNote[];
}

const bezDiakritiky = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function najdiProdukt(contract: Contract, databaze: ProductRecord[]): ProductRecord | null {
  const pojistovna = bezDiakritiky(contract.pojistovna ?? "");
  const produkt = bezDiakritiky(contract.produkt ?? "");
  return (
    databaze.find(
      (z) =>
        z.shoda.pojistovna.some((k) => pojistovna.includes(k)) &&
        z.shoda.produkt.some((k) => produkt.includes(k)),
    ) ?? null
  );
}

const SEKCE: { klic: string; nadpis: string; ma: (c: Coverage) => boolean }[] = [
  { klic: "invalidita", nadpis: "Invalidita", ma: (c) => c.invaliditaStupne.length > 0 },
  {
    klic: "kombinovanePojisteni",
    nadpis: "Kombinované pojištění",
    ma: (c) => c.kryjeSmrt && c.invaliditaStupne.length > 0,
  },
  { klic: "zavaznaOnemocneni", nadpis: "Závažná onemocnění", ma: (c) => c.typ === "zavazna_onemocneni" },
  { klic: "pracovniNeschopnost", nadpis: "Pracovní neschopnost", ma: (c) => c.typ === "pracovni_neschopnost" },
  { klic: "trvaleNasledkyUrazu", nadpis: "Trvalé následky úrazu", ma: (c) => c.typ === "trvale_nasledky" },
  { klic: "denniOdskodne", nadpis: "Denní odškodné", ma: (c) => c.typ === "denni_odskodne" },
];

const POPISKY: [keyof ProductSection, string][] = [
  ["pojistnaUdalost", "Kdy se plní"],
  ["cekaciDoba", "Čekací doba"],
  ["vyplata", "Výplata"],
  ["progrese", "Progrese"],
  ["maximalniDobaPlneni", "Nejdelší doba plnění"],
  ["osvcBezNemocenske", "OSVČ bez nemocenské"],
  ["bonus", "Navíc"],
];

/** Vybere z databáze jen to, co se týká pojištění sjednaných ve smlouvě. */
export function podminkyProSmlouvu(contract: Contract, zaznam: ProductRecord): ConditionsReport {
  const vsechna = contract.osoby.flatMap((o) => o.pojisteni);
  const poznamky: ConditionNote[] = [];
  for (const s of SEKCE) {
    const data = zaznam.pojisteni[s.klic];
    if (!data || Array.isArray(data) || !vsechna.some(s.ma)) continue;
    const dobre = POPISKY.filter(([k]) => typeof data[k] === "string").map(
      ([k, popis]) => `${popis}: ${data[k]}`,
    );
    poznamky.push({ nadpis: s.nadpis, dobre, pozor: data.omezeni ?? [] });
  }
  poznamky.push({ nadpis: "Platí pro všechna pojištění", dobre: [], pozor: Object.values(zaznam.obecne) });
  const navyseni = zaznam.pojisteni.garantovaneNavyseni;
  if (navyseni && !Array.isArray(navyseni) && navyseni.podminky) {
    poznamky.push({
      nadpis: "Navýšení bez zkoumání zdraví",
      dobre: [navyseni.podminky],
      pozor: navyseni.omezeni ?? [],
    });
  }
  return { produkt: `${zaznam.pojistovna} – ${zaznam.produkt}`, verze: zaznam.verzePodminek.join(", "), poznamky };
}
