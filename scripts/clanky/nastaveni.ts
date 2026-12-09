/**
 * Co o článcích není v jejich textu (první tři jsou i na homepage): pořadí ve výpisu (první je hlavní článek)
 * a věta do rámečku „Z průvodce“. Věta musí být v článku doslova; hlídá to test.
 */
export interface Nastaveni {
  slug: string;
  veta: string;
}

export const AUTOR = { jmeno: "Michal Pelech", inicialy: "MP" };

export const CLANKY: Nastaveni[] = [
  {
    slug: "kontrola-zivotniho-pojisteni",
    veta: "Jádro životního pojištění tvoří tři rizika: invalidita, závažná onemocnění a smrt, pokud na vašem příjmu někdo závisí.",
  },
  {
    slug: "investicni-zivotni-pojisteni",
    veta: "Odkupné může být nižší než hodnota vašeho účtu.",
  },
  {
    slug: "vypoved-zivotniho-pojisteni",
    veta: "Neplacení není výpověď.",
  },
];
