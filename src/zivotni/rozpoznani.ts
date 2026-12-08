/**
 * Hrubý odhad, co je nahraný dokument zač. Počítá jen výskyty typických slov,
 * běží v prohlížeči i na serveru a nic nikam neposílá. Slouží k tomu, aby se
 * faktura, pojistné podmínky nebo jiný dokument neodesílaly k rozpoznání.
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

/** Slova z pojištění majetku, auta, odpovědnosti a cest. */
const JINE_POJISTENI =
  /vozidl|povinn\w* ruceni|havarijni|registracni znack|domacnost|nemovitost|stavb[ay]\b|cestovni\w* pojist|pojisten\w* odpovednosti|pojisten\w* majetku|pravni\w* ochran/g;

export type DruhDokumentu = "smlouva" | "podminky" | "jine_pojisteni" | "cizi_jazyk" | "jiny";

/** Nejnižší laťka: v textu se aspoň dvakrát mluví o pojištění. Používá ji i server. */
export function mluviOPojisteni(text: string): boolean {
  return pocet(bezDiakritiky(text), /pojist/g) >= 2;
}

/** Vypadá text jako smlouva životního pojištění? */
export function vypadaJakoSmlouva(text: string): boolean {
  return druhDokumentu(text) === "smlouva";
}

export function druhDokumentu(text: string): DruhDokumentu {
  const t = bezDiakritiky(text);
  const pojisteni = pocet(t, /pojist/g);
  const zivotni = ZIVOTNI.filter((vzor) => vzor.test(t)).length;

  // Podmínky jsou text členěný na články, který se na pojistné podmínky sám odkazuje a není v něm žádná osoba.
  // Smlouva, ke které jsou podmínky přiložené, osobu obsahuje (rodné číslo nebo značku po anonymizaci), a zůstává smlouvou.
  const clanky = pocet(t, /\bclan(ek|ku)\b|\bcl\. ?\d/g);
  const maOsobu = /\b\d{6} ?\/ ?\d{3,4}\b|\[osoba/.test(t);
  if (pocet(t, /pojistn\w* podmink/g) >= 5 && clanky >= 20 && !maOsobu) return "podminky";

  if (pojisteni >= 5 && zivotni >= 2) return "smlouva";
  // Slovensky, anglicky nebo německy psaná smlouva.
  if (pocet(t, /poisten|poistn/g) >= 3 || pocet(t, /\binsurance\b|\bpolicyholder\b|\binsured\b/g) >= 3 || pocet(t, /versicherung/g) >= 3) return "cizi_jazyk";
  if (pojisteni >= 3 && pocet(t, JINE_POJISTENI) >= 2) return "jine_pojisteni";
  return "jiny";
}
