/**
 * Co o článcích není v jejich textu (první tři jsou i na homepage): pořadí ve výpisu (první je hlavní článek)
 * a věta do rámečku „Z průvodce“. Věta musí být v článku doslova; hlídá to test.
 */
export interface Nastaveni {
  slug: string;
  veta: string;
  /** Datum prvního vydání (ISO). Když chybí, použije se datum z řádku „Aktualizováno:“. */
  vydano?: string;
  /** Průvodci, kteří se v bloku „Další průvodce“ ukážou navíc k prvním třem. */
  navic?: string[];
}

export const CLANKY: Nastaveni[] = [
  {
    slug: "kontrola-zivotniho-pojisteni",
    vydano: "2026-12-09",
    navic: ["zruseni-zivotniho-pojisteni-a-dodaneni", "rizikove-vs-investicni-zivotni-pojisteni"],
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

/** Sekce průvodců na homepage podle návrhu: tři karty podle situace čtenáře a řádek s ostatními průvodci. */
export const NA_UVODU = {
  karty: [
    {
      slug: "zruseni-zivotniho-pojisteni-a-dodaneni",
      tema: "Ukončuji smlouvu",
      ikona: "calculator",
      nadpis: "Zrušení životního pojištění a dodanění",
      popisek: "Kdy musíte dodanit odpočty a příspěvky zaměstnavatele?",
      odkaz: "Spočítat dodanění",
      kotva: "#kalkulacka-dodaneni",
    },
    {
      slug: "zivotni-pojisteni-a-dane",
      tema: "Řeším daně",
      ikona: "receipt-text",
      nadpis: "Životní pojištění a daně",
      popisek: "Co si můžete odečíst z daní a kde najdete potvrzení pro daňové přiznání?",
      odkaz: "Přečíst o odpočtech",
    },
    {
      slug: "rizikove-vs-investicni-zivotni-pojisteni",
      tema: "Vybírám pojištění",
      ikona: "scale",
      nadpis: "Rizikové vs. investiční životní pojištění",
      popisek: "Kolik platíte za krytí, kolik jde do fondů a kdo nese riziko ztráty?",
      odkaz: "Porovnat oba typy",
    },
  ] as { slug: string; tema: string; ikona: string; nadpis: string; popisek: string; odkaz: string; kotva?: string }[],
  dalsi: [
    { slug: "kontrola-zivotniho-pojisteni", text: "Kontrola smlouvy" },
    { slug: "vypoved-zivotniho-pojisteni", text: "Výpověď smlouvy" },
    { slug: "odkupne-zivotni-pojisteni", text: "Odkupné" },
    { slug: "investicni-zivotni-pojisteni", text: "Investiční životní pojištění" },
  ],
};
