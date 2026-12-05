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
  kryjeSmrt: z.boolean().describe("true, když pojištění plní při smrti (i kombinovaná pojištění)"),
  invaliditaStupne: z
    .array(z.number())
    .describe("Stupně invalidity, při kterých pojištění plní: podmnožina [1,2,3]; jinak []"),
  pojistneMesicne: z.number().nullable().describe("Měsíční pojistné za toto pojištění po slevě v Kč"),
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
  konecPojisteni: z.string().nullable().describe("Datum konce pojištění ve tvaru RRRR-MM-DD"),
  pojistneMesicne: z.number().nullable().describe("Celkové měsíční pojistné v Kč"),
  osoby: z.array(PersonSchema),
});

export type Coverage = z.infer<typeof CoverageSchema>;
export type Person = z.infer<typeof PersonSchema>;
export type Contract = z.infer<typeof ContractSchema>;
