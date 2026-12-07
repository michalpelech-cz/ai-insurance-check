import type { Contract, Coverage } from "./schema";

const POLE: (keyof Coverage)[] = [
  "typ",
  "castka",
  "jednotka",
  "klesajici",
  "rocniPokles",
  "kryjeSmrt",
  "invaliditaStupne",
  "pojistneMesicne",
];

const stejne = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const klic = (c: Coverage, poradi: number) => `${c.kod || c.nazev}#${poradi}`;

/** Pojištění podle kódu; opakovaný kód u jedné osoby se rozliší pořadím. */
function podleKlice(pojisteni: Coverage[]): Map<string, Coverage> {
  const pocty = new Map<string, number>();
  const mapa = new Map<string, Coverage>();
  for (const c of pojisteni) {
    const zaklad = c.kod || c.nazev;
    const n = pocty.get(zaklad) ?? 0;
    pocty.set(zaklad, n + 1);
    mapa.set(klic(c, n), c);
  }
  return mapa;
}

/**
 * Vypíše rozdíly rozpoznané smlouvy proti správnému výsledku. Osoby se párují
 * podle pořadí, pojištění podle kódu a zbylá podle pořadí. Názvy pojištění se neporovnávají.
 */
export function porovnej(spravne: Contract, rozpoznane: Contract): string[] {
  const rozdily: string[] = [];
  for (const pole of ["typProduktu", "pocatekPojisteni", "konecPojisteni", "pojistneMesicne"] as const) {
    if (!stejne(spravne[pole], rozpoznane[pole])) {
      rozdily.push(`smlouva: ${pole} má být ${spravne[pole]}, je ${rozpoznane[pole]}`);
    }
  }
  if (spravne.osoby.length !== rozpoznane.osoby.length) {
    rozdily.push(`počet osob má být ${spravne.osoby.length}, je ${rozpoznane.osoby.length}`);
  }
  spravne.osoby.forEach((o, i) => {
    const r = rozpoznane.osoby[i];
    if (!r) return;
    for (const pole of ["role", "vek", "pohlavi"] as const) {
      if (o[pole] !== r[pole]) rozdily.push(`${o.oznaceni}: ${pole} má být ${o[pole]}, je ${r[pole]}`);
    }
    const a = podleKlice(o.pojisteni);
    const b = podleKlice(r.pojisteni);
    const pary: [Coverage, Coverage][] = [];
    for (const [k, c] of a) {
      const d = b.get(k);
      if (!d) continue;
      pary.push([c, d]);
      a.delete(k);
      b.delete(k);
    }
    // Co se nespárovalo podle kódu (model kód vynechal nebo zapsal jinak), spáruje se podle pořadí.
    const zbyleA = [...a.values()];
    const zbyleB = [...b.values()];
    zbyleA.forEach((c, k) => {
      const d = zbyleB[k];
      if (!d) return rozdily.push(`${o.oznaceni}: chybí ${c.kod} ${c.nazev}`);
      rozdily.push(`${o.oznaceni}: ${c.nazev}: kod má být ${JSON.stringify(c.kod)}, je ${JSON.stringify(d.kod)}`);
      pary.push([c, d]);
    });
    for (const d of zbyleB.slice(zbyleA.length)) rozdily.push(`${o.oznaceni}: navíc ${d.kod} ${d.nazev}`);
    for (const [c, d] of pary) {
      for (const pole of POLE) {
        if (!stejne(c[pole], d[pole])) {
          rozdily.push(`${o.oznaceni}: ${c.kod} ${c.nazev}: ${pole} má být ${JSON.stringify(c[pole])}, je ${JSON.stringify(d[pole])}`);
        }
      }
    }
  });
  return rozdily;
}
