import { z } from "zod";

/** Struktura, do které model převádí anonymizovaný text smlouvy. */
export const CoverageSchema = z.object({
  kod: z.string().nullable().describe("Kód pojištění ze smlouvy, např. ID2C; null když chybí"),
  nazev: z.string().describe("Název pojištění přesně podle smlouvy"),
  typ: z.enum(["smrt", "invalidita", "zavazna_onemocneni", "pracovni_neschopnost", "trvale_nasledky", "denni_odskodne", "hospitalizace", "jine"]),
  castka: z.number().describe("Pojistná částka v Kč (u denních dávek částka za den, u měsíční renty částka za měsíc)"),
  jednotka: z.enum(["jednorazove", "denni", "mesicni"]),
  klesajici: z.boolean().describe("true, když pojistná částka v čase klesá"),
  rocniPokles: z.number().nullable().describe("O kolik Kč se pojistná částka každý rok sníží, když klesá rovnoměrně; jinak null"),
  kryjeSmrt: z.boolean().describe("true, když pojištění plní při smrti (i kombinovaná pojištění)"),
  invaliditaStupne: z.array(z.number()).describe("Stupně invalidity, při kterých pojištění plní: podmnožina [1,2,3]; jinak []"),
  pojistneMesicne: z.number().nullable().describe("Měsíční pojistné za toto pojištění po slevě v Kč"),
  doba: z
    .string()
    .nullable()
    .describe("Pojistná doba tohoto pojištění krátce podle smlouvy, např. '27 let', 'do 65 let' nebo 'do 31. 12. 2054'; null když ji smlouva neuvádí"),
});

export const PersonSchema = z.object({
  oznaceni: z.string().describe("Např. 'Pojištěný 1' – nikdy skutečné jméno"),
  role: z.enum(["dospely", "dite"]),
  vek: z.number().nullable(),
  pohlavi: z.enum(["muz", "zena", "nezname"]),
  pojisteni: z.array(CoverageSchema),
});

export const ContractSchema = z.object({
  pojistovna: z.string().nullable(),
  produkt: z.string().nullable(),
  typProduktu: z.enum(["rizikove", "investicni", "kapitalove", "nezname"]),
  pocatekPojisteni: z.string().nullable().describe("Datum počátku pojištění ve tvaru RRRR-MM-DD"),
  konecPojisteni: z.string().nullable().describe("Datum konce pojištění ve tvaru RRRR-MM-DD"),
  pojistneMesicne: z.number().nullable().describe("Celkové měsíční pojistné v Kč"),
  osoby: z.array(PersonSchema),
});

export type Coverage = z.infer<typeof CoverageSchema>;
export type Person = z.infer<typeof PersonSchema>;
export type Contract = z.infer<typeof ContractSchema>;

/**
 * Načte smlouvu uloženou starší verzí aplikace: pole, která tehdy
 * neexistovala, doplní hodnotou null.
 */
export function nactiSmlouvu(data: unknown): Contract {
  const d = structuredClone(data) as {
    pocatekPojisteni?: unknown;
    osoby?: { pojisteni?: { rocniPokles?: unknown; doba?: unknown }[] }[];
  };
  if (d && typeof d === "object") {
    d.pocatekPojisteni ??= null;
    for (const o of d.osoby ?? [])
      for (const c of o.pojisteni ?? []) {
        c.rocniPokles ??= null;
        c.doba ??= null;
      }
  }
  return ContractSchema.parse(d);
}

/** Celé roky, které uplynuly od počátku pojištění. */
export function uplynuleRoky(pocatek: string | null, dnes: Date): number {
  const m = pocatek?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return 0;
  let roky = dnes.getFullYear() - +m[1];
  if (dnes.getMonth() + 1 < +m[2] || (dnes.getMonth() + 1 === +m[2] && dnes.getDate() < +m[3])) roky -= 1;
  return Math.max(0, roky);
}

/** Pojistná částka platná dnes: u rovnoměrně klesajících pojištění snížená o uplynulá výročí. */
export function aktualniCastka(c: Coverage, pocatek: string | null, dnes: Date): number {
  if (!c.klesajici || !c.rocniPokles) return c.castka;
  return Math.max(0, Math.round(c.castka - c.rocniPokles * uplynuleRoky(pocatek, dnes)));
}

/** Text od modelu zbavený odkazů a řídicích znaků a zkrácený na danou délku. */
export function ocisti(s: string, nejvys: number): string {
  const cisty = s
    .replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, " ")
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, "[odkaz]")
    .replace(/\s+/g, " ")
    .trim();
  return cisty.length > nejvys ? `${cisty.slice(0, nejvys - 1).trimEnd()}…` : cisty;
}
const ocistiNeboNull = (s: string | null, nejvys: number) => (s === null ? null : ocisti(s, nejvys) || null);

/**
 * Smlouva přečtená modelem s omezenou délkou textů a počtem položek. Kdyby se
 * do smlouvy někdo pokusil propašovat vlastní text, do výsledku se ho vejde jen pár slov.
 */
export function ocistiSmlouvu(c: Contract): Contract {
  return {
    ...c,
    pojistovna: ocistiNeboNull(c.pojistovna, 80),
    produkt: ocistiNeboNull(c.produkt, 80),
    osoby: c.osoby.slice(0, 12).map((o, i) => ({
      ...o,
      // Označení osoby je vždy „Pojištěný N“; cokoli jiného by mohlo být jméno nebo cizí text.
      oznaceni: /^Pojištěn[ýá] \d{1,2}$/.test(o.oznaceni) ? o.oznaceni : `Pojištěný ${i + 1}`,
      pojisteni: o.pojisteni.slice(0, 60).map((p) => ({
        ...p,
        kod: ocistiNeboNull(p.kod, 20),
        nazev: ocisti(p.nazev, 120) || "Pojištění bez názvu",
        doba: ocistiNeboNull(p.doba, 30),
        invaliditaStupne: [...new Set(p.invaliditaStupne.filter((s) => s === 1 || s === 2 || s === 3))],
      })),
    })),
  };
}

const NEJVYSSI_CASTKA: Record<Coverage["jednotka"], number> = { jednorazove: 50_000_000, denni: 20_000, mesicni: 500_000 };

/** Názvy pojištění, u kterých částka nebo pojistné vybočuje z rozumných mezí a stojí za porovnání se smlouvou. */
export function neobvykleCastky(c: Contract): string[] {
  const spatne = (x: number | null, nejvys: number) => x !== null && (!Number.isFinite(x) || x < 0 || x > nejvys);
  return [
    ...new Set(
      c.osoby.flatMap((o) =>
        o.pojisteni.filter((p) => spatne(p.castka, NEJVYSSI_CASTKA[p.jednotka]) || spatne(p.pojistneMesicne, 100_000)).map((p) => p.nazev),
      ),
    ),
  ];
}
