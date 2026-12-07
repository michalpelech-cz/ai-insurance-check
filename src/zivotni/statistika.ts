import { z } from "zod";
import type { Profile, Report } from "./evaluate";
import type { Contract } from "./schema";

/**
 * Anonymní souhrn jedné kontroly pro statistiky. Neobsahuje nic, podle čeho by
 * šel poznat člověk: částky jsou zaokrouhlené, věk, příjem a ostatní údaje
 * o domácnosti jen v hrubých pásmech, datum jen jako měsíc.
 */
const kratky = z.string().max(80);
const PojisteniStat = z.object({
  kod: z.string().max(20).nullable(),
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
  castka: z.number(),
  jednotka: z.enum(["jednorazove", "denni", "mesicni"]),
  pojistne: z.number().nullable(),
  klesajici: z.boolean(),
  kryjeSmrt: z.boolean(),
  invaliditaStupne: z.array(z.number().int().min(1).max(3)).max(3),
  doba: z.string().max(30).nullable(),
});
const HodnoceniStat = z.object({
  riziko: kratky,
  stav: z.enum(["ok", "hrana", "nedostatecne", "info"]),
  /** Kolik procent minima a optima krytí pokrývá, po pěti procentech; null, když potřeba není. */
  podilMinima: z.number().nullable(),
  podilOptima: z.number().nullable(),
});
const OsobaStat = z.object({
  role: z.enum(["dospely", "dite"]),
  vek: kratky.nullable(),
  pohlavi: z.enum(["muz", "zena", "nezname"]),
  zdrojPrijmu: z.enum(["zamestnanec", "osvc", "rodicovska", "bez_prijmu"]).nullable(),
  prijem: kratky.nullable(),
  pojisteni: z.array(PojisteniStat).max(60),
  hodnoceni: z.array(HodnoceniStat).max(20),
});
export const StatistikaSchema = z.object({
  verze: z.literal(1),
  mesic: z.string().regex(/^\d{4}-\d{2}$/),
  pojistovna: kratky.nullable(),
  produkt: kratky.nullable(),
  typProduktu: z.enum(["rizikove", "investicni", "kapitalove", "nezname"]),
  rokSjednani: z.number().int().nullable(),
  pojistneMesicne: z.number().nullable(),
  osoby: z.array(OsobaStat).max(12),
  domacnost: z.object({
    vydaje: kratky,
    dluhy: kratky,
    rezervy: kratky,
    maDeti: z.boolean(),
    nejmladsiDite: kratky.nullable(),
  }),
  /** Pojištění s malým užitkem, která report navrhuje zrušit. */
  drobnaPojisteni: z.object({ pocet: z.number().int(), pojistne: z.number() }),
});
export type Statistika = z.infer<typeof StatistikaSchema>;

const na = (x: number, krok: number) => Math.round(x / krok) * krok;
const tis = (x: number) => `${Math.round(x / 1000)}`;

/** Pásmo po `krok` Kč, např. "40–60 tis. Kč"; nad `strop` jedno otevřené pásmo. */
function pasmo(x: number, krok: number, strop: number): string {
  if (x >= strop) return `${tis(strop)}+ tis. Kč`;
  const od = Math.floor(Math.max(0, x) / krok) * krok;
  return `${tis(od)}–${tis(od + krok)} tis. Kč`;
}

export function pasmoVeku(vek: number | null): string | null {
  if (vek === null) return null;
  if (vek < 18) return vek < 6 ? "0–5" : vek < 15 ? "6–14" : "15–17";
  if (vek >= 60) return "60+";
  const od = vek < 30 ? 18 : Math.floor(vek / 10) * 10;
  return `${od}–${vek < 30 ? 29 : od + 9}`;
}

function pasmoDluhu(x: number): string {
  if (x <= 0) return "žádné";
  if (x < 500_000) return "do 500 tis. Kč";
  if (x < 2_000_000) return "0,5–2 mil. Kč";
  if (x < 5_000_000) return "2–5 mil. Kč";
  return "5+ mil. Kč";
}

function pasmoRezerv(rezervy: number, vydaje: number): string {
  const mesicu = vydaje > 0 ? rezervy / vydaje : 0;
  return mesicu < 1 ? "méně než 1 měsíc výdajů" : mesicu < 3 ? "1–3 měsíce" : mesicu < 6 ? "3–6 měsíců" : mesicu < 12 ? "6–12 měsíců" : "rok a víc";
}

/** Jednorázové částky na 50 000 Kč (malé na 10 000 Kč), denní a měsíční dávky na 50 Kč. */
function zaokrouhliCastku(castka: number, jednotka: "jednorazove" | "denni" | "mesicni"): number {
  if (jednotka !== "jednorazove") return na(castka, castka < 2000 ? 50 : 500);
  return castka < 100_000 ? na(castka, 10_000) : na(castka, 50_000);
}

const podil = (ma: number, cil: number) => (cil > 0 ? Math.min(300, na((ma / cil) * 100, 5)) : null);
const orez = (s: string | null, n = 80) => (s === null ? null : s.slice(0, n));

export function zaznamStatistiky(c: Contract, profil: Profile, report: Report, dnes: Date = new Date()): Statistika {
  let poradiDospeleho = -1;
  const deti = c.osoby.filter((o) => o.role === "dite");
  return {
    verze: 1,
    mesic: `${dnes.getFullYear()}-${String(dnes.getMonth() + 1).padStart(2, "0")}`,
    pojistovna: orez(c.pojistovna),
    produkt: orez(c.produkt),
    typProduktu: c.typProduktu,
    rokSjednani: c.pocatekPojisteni && /^\d{4}/.test(c.pocatekPojisteni) ? Number(c.pocatekPojisteni.slice(0, 4)) : null,
    pojistneMesicne: c.pojistneMesicne === null ? null : na(c.pojistneMesicne, 50),
    osoby: c.osoby.map((o) => {
      const dospely = o.role === "dospely" ? profil.dospeli[++poradiDospeleho] : undefined;
      return {
        role: o.role,
        vek: pasmoVeku(o.vek),
        pohlavi: o.pohlavi,
        zdrojPrijmu: dospely?.status ?? null,
        prijem: dospely ? pasmo(dospely.prijem, 20_000, 120_000) : null,
        pojisteni: o.pojisteni.map((p) => ({
          kod: orez(p.kod, 20),
          typ: p.typ,
          castka: zaokrouhliCastku(p.castka, p.jednotka),
          jednotka: p.jednotka,
          pojistne: p.pojistneMesicne === null ? null : na(p.pojistneMesicne, 10),
          klesajici: p.klesajici,
          kryjeSmrt: p.kryjeSmrt,
          invaliditaStupne: p.invaliditaStupne.filter((x) => x >= 1 && x <= 3),
          doba: orez(p.doba, 30),
        })),
        hodnoceni: report.nalezy
          .filter((n) => n.osoba === o.oznaceni)
          .map((n) => ({
            riziko: n.riziko.slice(0, 80),
            stav: n.stav,
            podilMinima: podil(n.ma, n.minimum),
            podilOptima: podil(n.ma, n.optimum),
          })),
      };
    }),
    domacnost: {
      vydaje: pasmo(profil.vydaje, 20_000, 120_000),
      dluhy: pasmoDluhu(profil.dluhy),
      rezervy: pasmoRezerv(profil.rezervy, profil.vydaje),
      maDeti: profil.vekNejmladsihoDitete !== null || deti.length > 0,
      nejmladsiDite: pasmoVeku(profil.vekNejmladsihoDitete !== null ? Math.min(profil.vekNejmladsihoDitete, 17) : null),
    },
    drobnaPojisteni: {
      pocet: report.uspory.length,
      pojistne: na(report.uspory.reduce((s, u) => s + u.pojistne, 0), 10),
    },
  };
}
