import { z } from "zod";

/** Struktura, do které model převádí anonymizovaný text smlouvy. */
export const CoverageSchema = z.object({
  kod: z.string().nullable().describe("Kód pojištění ze smlouvy, např. ID2C; null když chybí"),
  nazev: z.string().describe("Název pojištění přesně podle smlouvy"),
  typ: z.enum([
    "smrt",
    "invalidita",
    "zavazna_onemocneni",
    "pracovni_neschopnost",
    "trvale_nasledky",
    "denni_odskodne",
    "hospitalizace",
    "jine",
  ]),
  castka: z.number().describe("Pojistná částka v Kč (u denních dávek částka za den)"),
  jednotka: z.enum(["jednorazove", "denni", "mesicni"]),
  klesajici: z.boolean().describe("true, když pojistná částka v čase klesá"),
  rocniPokles: z
    .number()
    .nullable()
    .describe("O kolik Kč se pojistná částka každý rok sníží, když klesá rovnoměrně; jinak null"),
  kryjeSmrt: z.boolean().describe("true, když pojištění plní při smrti (i kombinovaná pojištění)"),
  invaliditaStupne: z
    .array(z.number())
    .describe("Stupně invalidity, při kterých pojištění plní: podmnožina [1,2,3]; jinak []"),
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
    for (const o of d.osoby ?? []) for (const c of o.pojisteni ?? []) {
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
