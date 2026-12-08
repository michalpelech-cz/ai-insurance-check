/**
 * Hrubý odhad, jestli nahraný text je smlouva životního pojištění. Počítá jen
 * výskyty typických slov, běží v prohlížeči i na serveru a nic nikam neposílá.
 * Slouží k tomu, aby se faktura nebo jiný dokument neodesílal k rozpoznání.
 */
const bezDiakritiky = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const pocet = (text: string, vzor: RegExp) => text.match(vzor)?.length ?? 0;

/** Slova, která se v životním pojištění opakují; u pojištění auta nebo domácnosti chybí. */
const ZIVOTNI = [
  /zivotni\w* pojist/,
  /invalidit/,
  /\bsmrt/,
  /zavazn\w* onemocneni/,
  /pracovni\w* neschopnost/,
  /trval\w* nasledk/,
  /hospitalizac/,
  /obmyslen/,
  /pojisten\w* osob/,
  /dozit/,
];

/** Nejnižší laťka: v textu se aspoň dvakrát mluví o pojištění. Používá ji i server. */
export function mluviOPojisteni(text: string): boolean {
  return pocet(bezDiakritiky(text), /pojist/g) >= 2;
}

/** Vypadá text jako smlouva životního pojištění? */
export function vypadaJakoSmlouva(text: string): boolean {
  const t = bezDiakritiky(text);
  return pocet(t, /pojist/g) >= 5 && ZIVOTNI.filter((vzor) => vzor.test(t)).length >= 2;
}
