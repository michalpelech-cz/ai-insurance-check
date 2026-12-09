/**
 * Co o článcích není v jejich textu: pořadí ve výpisu (první je hlavní článek), kategorie
 * a věta do rámečku „Z průvodce“. Věta musí být v článku doslova; hlídá to test.
 */
export interface Nastaveni {
  slug: string;
  kategorie: string;
  veta: string;
}

export const AUTOR = { jmeno: "Michal Pelech", inicialy: "MP" };

export const CLANKY: Nastaveni[] = [
  {
    slug: "kontrola-zivotniho-pojisteni",
    kategorie: "Základy",
    veta: "Jádro životního pojištění tvoří tři rizika: invalidita, závažná onemocnění a smrt, pokud na vašem příjmu někdo závisí.",
  },
  {
    slug: "investicni-zivotni-pojisteni",
    kategorie: "Investiční pojištění",
    veta: "Odkupné může být nižší než hodnota vašeho účtu.",
  },
  {
    slug: "vypoved-zivotniho-pojisteni",
    kategorie: "Ukončení smlouvy",
    veta: "Neplacení není výpověď.",
  },
];
