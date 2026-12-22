/**
 * Co o článcích není v jejich textu (první tři jsou i na homepage): pořadí ve výpisu (první je hlavní článek)
 * a věta do rámečku „Z průvodce“. Věta musí být v článku doslova; hlídá to test.
 */
export interface Nastaveni {
  slug: string;
  veta: string;
  /** Datum prvního vydání (ISO). Když chybí, použije se datum z řádku „Aktualizováno:“. */
  vydano?: string;
}

export const CLANKY: Nastaveni[] = [
  {
    slug: "kontrola-zivotniho-pojisteni",
    vydano: "2026-12-09",
    veta: "Jádro životního pojištění tvoří tři rizika: invalidita, závažná onemocnění a smrt, pokud na vašem příjmu někdo závisí.",
  },
  {
    slug: "investicni-zivotni-pojisteni",
    vydano: "2026-12-09",
    veta: "Odkupné může být nižší než hodnota vašeho účtu.",
  },
  {
    slug: "vypoved-zivotniho-pojisteni",
    vydano: "2026-12-09",
    veta: "Neplacení není výpověď.",
  },
  {
    slug: "odkupne-zivotni-pojisteni",
    vydano: "2026-12-15",
    veta: "Odkupné není totéž co vrácení pojistného při odstoupení od smlouvy.",
  },
  {
    slug: "zivotni-pojisteni-a-dane",
    vydano: "2026-12-15",
    veta: "Pojistné na soukromé životní pojištění je odpočet od základu daně, ne sleva na dani.",
  },
  {
    slug: "zruseni-zivotniho-pojisteni-a-dodaneni",
    vydano: "2026-12-22",
    veta: "Navrací se totiž jen skutečně využitá daňová podpora",
  },
  {
    slug: "rizikove-vs-investicni-zivotni-pojisteni",
    vydano: "2026-12-22",
    veta: "Obchodní název produktu často neřekne všechno.",
  },
];
