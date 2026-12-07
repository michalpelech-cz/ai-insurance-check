import { z } from "zod";
import type { ProductRecord } from "./produkty";
import type { Contract } from "./schema";

/** Druhy pojištění, ke kterým v podmínkách hledáme výluky a omezení. */
export const TYPY_SEKCI = [
  "invalidita",
  "kombinovanePojisteni",
  "zavaznaOnemocneni",
  "pracovniNeschopnost",
  "trvaleNasledkyUrazu",
  "denniOdskodne",
] as const;
export type TypSekce = (typeof TYPY_SEKCI)[number];

const veta = (popis: string) => z.string().nullable().describe(`${popis}; null, když to podmínky neuvádějí`);

/** Struktura, do které model převádí text pojistných podmínek nahraných uživatelem. */
export const PodminkySchema = z.object({
  jsouToPodminky: z
    .boolean()
    .describe("true, když je dokument pojistnými podmínkami životního pojištění; false u čehokoli jiného"),
  pojistovna: z.string().nullable(),
  produkt: z.string().nullable(),
  verze: z.array(z.string()).describe("Označení a verze podmínek, např. 'VPP-BM20-0006'"),
  obecne: z
    .array(z.string())
    .describe("Výluky a omezení platné pro všechna pojištění, každé jednou větou s odkazem na článek"),
  sekce: z.array(
    z.object({
      typ: z.enum(TYPY_SEKCI),
      pojistnaUdalost: veta("Co musí nastat, aby pojišťovna plnila"),
      cekaciDoba: veta("Čekací doba"),
      vyplata: veta("Jak a kolikrát se plnění vyplácí"),
      progrese: veta("Progresivní plnění u trvalých následků"),
      maximalniDobaPlneni: veta("Nejdelší doba, po kterou se plní"),
      osvcBezNemocenske: veta("Jak se pracovní neschopnost dokládá u OSVČ bez nemocenského pojištění"),
      omezeni: z.array(z.string()).describe("Výluky a omezení tohoto pojištění, každé jednou větou s odkazem na článek"),
    }),
  ),
});
export type Podminky = z.infer<typeof PodminkySchema>;

/** Druhy pojištění sjednané ve smlouvě; jen k nim se model v podmínkách dívá. */
export function typySmlouvy(c: Contract): TypSekce[] {
  const vsechna = c.osoby.flatMap((o) => o.pojisteni);
  const ma: Record<TypSekce, boolean> = {
    invalidita: vsechna.some((p) => p.invaliditaStupne.length > 0),
    kombinovanePojisteni: vsechna.some((p) => p.kryjeSmrt && p.invaliditaStupne.length > 0),
    zavaznaOnemocneni: vsechna.some((p) => p.typ === "zavazna_onemocneni"),
    pracovniNeschopnost: vsechna.some((p) => p.typ === "pracovni_neschopnost"),
    trvaleNasledkyUrazu: vsechna.some((p) => p.typ === "trvale_nasledky"),
    denniOdskodne: vsechna.some((p) => p.typ === "denni_odskodne"),
  };
  return TYPY_SEKCI.filter((t) => ma[t]);
}

/** Převede podmínky přečtené modelem na stejný záznam, jaký má databáze produktů. */
export function naZaznam(p: Podminky, c: Contract): ProductRecord {
  const pojisteni: ProductRecord["pojisteni"] = {};
  for (const s of p.sekce) {
    const { typ, omezeni, ...pole } = s;
    pojisteni[typ] = {
      ...Object.fromEntries(Object.entries(pole).filter(([, v]) => typeof v === "string" && v.trim())),
      omezeni,
    };
  }
  return {
    pojistovna: p.pojistovna ?? c.pojistovna ?? "Pojišťovna neuvedena",
    produkt: p.produkt ?? c.produkt ?? "produkt neuveden",
    shoda: { pojistovna: [], produkt: [] },
    verzePodminek: p.verze,
    obecne: Object.fromEntries(p.obecne.map((v, i) => [String(i), v])),
    pojisteni,
  };
}

/** Rodné číslo v textu znamená, že uživatel nahrál smlouvu místo podmínek. */
export const vypadaJakoSmlouva = (text: string) => /(?<!\d)\d{6}\s?\/\s?\d{3,4}(?!\d)/.test(text);

/** Nejdelší text podmínek, který pošleme modelu (zhruba 150 stran). */
export const MAX_ZNAKU_PODMINEK = 600_000;
