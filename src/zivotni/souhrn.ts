import { vyberMoznost, type Finding, type Report } from "./evaluate";

export interface Krok {
  druh: "navysit" | "zrusit" | "zvazit";
  text: string;
  osoba: string;
  /** Věta do shrnutí, bez jména osoby a bez ceny. */
  popis: string;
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
      text: `${n.osoba}: ${n.riziko} – do minima chybí ${castka(n.minimum - n.ma, n.jednotka)}`,
      osoba: n.osoba,
      popis:
        n.ma > 0
          ? `${n.riziko}, do minima chybí ${castka(n.minimum - n.ma, n.jednotka)}.`
          : `${n.riziko} chybí, minimum je ${castka(n.minimum, n.jednotka)}.`,
      mesicne: n.cenaDoplneni,
    });
  }
  for (const u of report.uspory) {
    kroky.push({
      druh: "zrusit",
      text: `${u.osoba}: ${u.nazev} – pojištění s malým užitkem`,
      osoba: u.osoba,
      popis: `${u.nazev}, pojištění s malým užitkem.`,
      mesicne: -u.pojistne,
    });
  }
  // Rizika na hraně: plné optimum bývá mimo rozpočet, proto jen cena za jeden krok navýšení.
  for (const n of naHrane.filter((x) => vaha(x) >= 0.5 && x.sazba).slice(0, 3)) {
    const krok = n.jednotka === "Kč" ? 500_000 : 100;
    kroky.push({
      druh: "zvazit",
      text: `${n.osoba}: ${n.riziko} – každých ${castka(krok, n.jednotka)} navíc`,
      osoba: n.osoba,
      popis: `${n.riziko}, každých ${castka(krok, n.jednotka)} navíc.`,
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
        : "Podle našich pravidel jsou všechna hodnocená rizika v pořádku.";

  return {
    verdikt,
    veta,
    problemy,
    kroky,
    bilance,
    novePojistne: bilance !== null && soucasnePojistne ? soucasnePojistne + bilance : null,
  };
}

export interface Prideleni {
  osoba: string;
  riziko: string;
  jednotka: Finding["jednotka"];
  /** O kolik krytí navýšit nad rámec nutných úprav. */
  navyseni: number;
  mesicne: number;
  /** Krytí po všech úpravách. */
  vysledne: number;
  optimum: number;
}

/**
 * Rozdělí měsíční částku mezi rizika, která po nutných úpravách ještě nedosahují
 * optima. Přidává po krocích vždy tam, kde je právě největší vážená mezera,
 * takže peníze nejdou celé do jednoho rizika.
 */
export function rozdelRozpocet(
  nalezy: Finding[],
  kDispozici: number,
): { polozky: Prideleni[]; vycerpano: number } {
  const kandidati = nalezy
    .filter((n) => n.optimum > 0 && vaha(n) >= 0.5 && (n.stupen ? n.moznosti?.length : n.sazba))
    .map((n) => ({
      n,
      pridano: 0,
      cena: 0,
      krok: n.jednotka === "Kč" ? 100_000 : 50,
    }))
    .filter((k) => k.n.poNutnychUpravach < k.n.optimum);
  type Kandidat = (typeof kandidati)[number];
  const ma = (k: Kandidat) => k.n.poNutnychUpravach + k.pridano;
  const vejdeSe = (k: Kandidat) => ma(k) + k.krok <= k.n.optimum;
  /** Ostatní stupně invalidity téže osoby, které jsou také kandidáty. */
  const sourozenci = (k: Kandidat) =>
    kandidati.filter((x) => x.n.osoba === k.n.osoba && x.n.stupen && k.n.stupen);

  /** Čím se krok u kandidáta koupí: sazba a kandidáti, kterým se krytí zvýší. */
  const nakup = (k: Kandidat): { sazba: number; komu: Kandidat[] } | null => {
    if (!k.n.stupen) return { sazba: k.n.sazba!, komu: [k] };
    const skupina = sourozenci(k);
    const potrebne = skupina.filter(vejdeSe).map((x) => x.n.stupen!);
    const plne = skupina.filter((x) => !vejdeSe(x)).map((x) => x.n.stupen!);
    const m = vyberMoznost(
      k.n.moznosti!.filter((x) => x.stupne.includes(k.n.stupen!)),
      potrebne,
      plne,
    );
    return m && { sazba: m.sazba, komu: skupina.filter((x) => m.stupne.includes(x.n.stupen!)) };
  };

  let zbyva = Math.max(0, kDispozici);
  for (;;) {
    let nej: { k: Kandidat; sazba: number; komu: Kandidat[] } | null = null;
    let nejSkore = 0;
    for (const k of kandidati) {
      if (!vejdeSe(k)) continue;
      const n = nakup(k);
      if (!n || k.krok * n.sazba > zbyva) continue;
      const skore = ((k.n.optimum - ma(k)) / k.n.optimum) * vaha(k.n);
      if (skore > nejSkore) [nej, nejSkore] = [{ k, ...n }, skore];
    }
    if (!nej) break;
    for (const x of nej.komu) x.pridano += nej.k.krok;
    nej.k.cena += nej.k.krok * nej.sazba;
    zbyva -= nej.k.krok * nej.sazba;
  }

  const polozky = kandidati
    .filter((k) => k.pridano > 0)
    .map((k) => ({
      osoba: k.n.osoba,
      riziko: k.n.riziko,
      jednotka: k.n.jednotka,
      navyseni: k.pridano,
      mesicne: Math.round(k.cena),
      vysledne: ma(k),
      optimum: k.n.optimum,
    }));
  return { polozky, vycerpano: polozky.reduce((s, p) => s + p.mesicne, 0) };
}
