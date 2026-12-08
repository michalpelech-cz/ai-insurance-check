import type { Finding, Report } from "./evaluate";

export interface Krok {
  druh: "navysit" | "zrusit";
  text: string;
  osoba: string;
  /** Věta do shrnutí, bez jména osoby a bez ceny. */
  popis: string;
}

export interface Souhrn {
  verdikt: "dobre" | "mezery" | "vazne";
  veta: string;
  problemy: { nadpis: string; text: string }[];
  kroky: Krok[];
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

const castka = (x: number, j: Finding["jednotka"]) => `${Math.round(x).toLocaleString("cs-CZ")} ${j}`;

/** Podíl potřeby, který krytí nepokrývá (0 až 1). */
function mezera(n: Finding): number {
  const cil = n.stav === "nedostatecne" ? n.minimum : n.optimum;
  return cil > 0 ? Math.max(0, cil - n.ma) / cil : 0;
}

/** Seřadí nálezy od nejzávažnějšího; nedostatečná krytí mají vždy přednost před těmi na hraně. */
export function seradProblemy(nalezy: Finding[]): Finding[] {
  const skore = (n: Finding) => (n.stav === "nedostatecne" ? 10 : 0) + mezera(n) * vaha(n);
  return nalezy.filter((n) => (n.stav === "nedostatecne" || n.stav === "hrana") && n.optimum > 0).sort((a, b) => skore(b) - skore(a));
}

export function souhrn(report: Report): Souhrn {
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
        n.ma > 0 ? `${n.riziko}, do minima chybí ${castka(n.minimum - n.ma, n.jednotka)}.` : `${n.riziko} chybí, minimum je ${castka(n.minimum, n.jednotka)}.`,
    });
  }
  for (const u of report.uspory) {
    kroky.push({
      druh: "zrusit",
      text: `${u.osoba}: ${u.nazev} – pojištění s malým užitkem`,
      osoba: u.osoba,
      popis: `${u.nazev}, pojištění s malým užitkem.`,
    });
  }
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
  };
}

/** Řádek ve shrnutí: zjištění a koho se týká. */
export interface PolozkaShrnuti {
  text: string;
  osoby: string;
}

/** „Pojištěný 1“, „Pojištěný 2“ → „Pojištěný 1, 2“; různorodá označení se jen spojí čárkou. */
export function vycetOsob(osoby: string[]): string {
  const casti = osoby.map((o) => o.match(/^(.*\D) (\d+)$/));
  const stejne = casti.every((m) => m && m[1] === casti[0]![1]);
  return stejne && osoby.length > 1 ? `${casti[0]![1]} ${casti.map((m) => m![2]).join(", ")}` : osoby.join(", ");
}

/** Dva sloupce shrnutí. Stejné zjištění u více osob je jeden řádek s výčtem osob. */
export function sloupceShrnuti(report: Report): { podMinimem: PolozkaShrnuti[]; malyUzitek: PolozkaShrnuti[] } {
  const slouc = (radky: { text: string; osoba: string }[]) => {
    const podleTextu = new Map<string, string[]>();
    for (const r of radky) podleTextu.set(r.text, [...(podleTextu.get(r.text) ?? []), r.osoba]);
    return [...podleTextu].map(([text, osoby]) => ({ text, osoby: vycetOsob([...new Set(osoby)]) }));
  };
  return {
    podMinimem: slouc(
      souhrn(report)
        .kroky.filter((k) => k.druh === "navysit")
        .map((k) => ({ text: k.popis, osoba: k.osoba })),
    ),
    malyUzitek: slouc(report.uspory.map((u) => ({ text: u.nazev, osoba: u.osoba }))),
  };
}
