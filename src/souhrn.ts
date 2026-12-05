import type { Finding, Report } from "./evaluate";

export interface Krok {
  druh: "navysit" | "zrusit" | "zvazit";
  text: string;
  /** Dopad na měsíční pojistné: kladný zdražuje, záporný zlevňuje, null neumíme odhadnout. */
  mesicne: number | null;
}

export interface Souhrn {
  verdikt: "dobre" | "mezery" | "vazne";
  veta: string;
  problemy: { nadpis: string; text: string }[];
  kroky: Krok[];
  /** Součet nutných navýšení a úspor; null, pokud některou cenu neznáme. */
  bilance: number | null;
  /** Pojistné po úpravách; null, pokud neznáme současné pojistné nebo bilanci. */
  novePojistne: number | null;
}

/** Jak moc dané riziko ohrožuje domácnost, když je podhodnocené. */
const VAHA: [RegExp, number][] = [
  [/^Invalidita III\./, 1],
  [/^Smrt/, 1],
  [/^Invalidita II\./, 0.9],
  [/^Invalidita I\./, 0.6],
  [/^Závažná/, 0.6],
  [/^Pracovní/, 0.5],
];
const vaha = (n: Finding) => VAHA.find(([re]) => re.test(n.riziko))?.[1] ?? 0.3;

const castka = (x: number, j: Finding["jednotka"]) =>
  `${Math.round(x).toLocaleString("cs-CZ")} ${j}`;

/** Podíl potřeby, který krytí nepokrývá (0 až 1). */
function mezera(n: Finding): number {
  const cil = n.stav === "nedostatecne" ? n.minimum : n.optimum;
  return cil > 0 ? Math.max(0, cil - n.ma) / cil : 0;
}

/** Seřadí nálezy od nejzávažnějšího; nedostatečná krytí mají vždy přednost před těmi na hraně. */
export function seradProblemy(nalezy: Finding[]): Finding[] {
  const skore = (n: Finding) => (n.stav === "nedostatecne" ? 10 : 0) + mezera(n) * vaha(n);
  return nalezy
    .filter((n) => (n.stav === "nedostatecne" || n.stav === "hrana") && n.optimum > 0)
    .sort((a, b) => skore(b) - skore(a));
}

export function souhrn(report: Report, soucasnePojistne: number | null): Souhrn {
  const serazene = seradProblemy(report.nalezy);
  const nedostatky = serazene.filter((n) => n.stav === "nedostatecne");
  const naHrane = serazene.filter((n) => n.stav === "hrana");

  const problemy = serazene.slice(0, 3).map((n) => ({
    nadpis: `${n.osoba}: ${n.riziko}`,
    text:
      n.stav === "nedostatecne"
        ? `Máte ${castka(n.ma, n.jednotka)}, k udržení domácnosti je potřeba aspoň ${castka(n.minimum, n.jednotka)}. Chybí ${castka(n.minimum - n.ma, n.jednotka)}.`
        : n.minimum > 0
          ? `Máte ${castka(n.ma, n.jednotka)}. Nezbytné minimum (${castka(n.minimum, n.jednotka)}) to pokrývá, ale plnou náhradu příjmu (${castka(n.optimum, n.jednotka)}) ne.`
          : `Máte ${castka(n.ma, n.jednotka)}. Domácnost by to finančně ustála, ale plná náhrada příjmu by vyžadovala ${castka(n.optimum, n.jednotka)}.`,
  }));

  const kroky: Krok[] = [];
  for (const n of nedostatky) {
    kroky.push({
      druh: "navysit",
      text: `${n.osoba}: ${n.riziko} – navýšit o ${castka(n.minimum - n.ma, n.jednotka)}`,
      mesicne: n.cenaDoplneni,
    });
  }
  for (const u of report.uspory) {
    kroky.push({
      druh: "zrusit",
      text: `${u.osoba}: zrušit ${u.nazev}`,
      mesicne: -u.pojistne,
    });
  }
  // Rizika na hraně: plné optimum bývá mimo rozpočet, proto jen cena za jeden krok navýšení.
  for (const n of naHrane.filter((x) => vaha(x) >= 0.5 && x.sazba).slice(0, 3)) {
    const krok = n.jednotka === "Kč" ? 500_000 : 100;
    kroky.push({
      druh: "zvazit",
      text: `${n.osoba}: ${n.riziko} – každých ${castka(krok, n.jednotka)} navíc`,
      mesicne: Math.round(krok * n.sazba!),
    });
  }

  const povinne = kroky.filter((k) => k.druh !== "zvazit");
  const bilance = povinne.some((k) => k.mesicne === null)
    ? null
    : povinne.reduce((s, k) => s + (k.mesicne ?? 0), 0);

  const verdikt = nedostatky.length ? "vazne" : naHrane.length ? "mezery" : "dobre";
  const veta =
    verdikt === "vazne"
      ? `Smlouva má ${nedostatky.length === 1 ? "jednu vážnou mezeru" : `vážné mezery (${nedostatky.length})`}: při některých událostech by domácnost nevyšla s penězi.`
      : verdikt === "mezery"
        ? "Smlouva pokrývá to nezbytné. U některých rizik ale nenahradí celý příjem."
        : "Smlouva je vzhledem k vaší situaci nastavená dobře.";

  return {
    verdikt,
    veta,
    problemy,
    kroky,
    bilance,
    novePojistne: bilance !== null && soucasnePojistne ? soucasnePojistne + bilance : null,
  };
}
