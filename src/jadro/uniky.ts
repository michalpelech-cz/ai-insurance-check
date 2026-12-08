import { z } from "zod";

/**
 * Učení z chyb anonymizace. Když v textu zůstane osobní údaj, zaznamenáme si
 * jen jeho typ, tvar (písmena a číslice nahrazené zástupnými znaky) a popisek,
 * za kterým stál. Údaj samotný se nikdy neposílá ani neukládá.
 */
export const TYPY_UDAJU = {
  jmeno: "Jméno",
  adresa: "Adresa",
  rodne_cislo: "Rodné číslo",
  datum_narozeni: "Datum narození",
  telefon: "Telefon",
  email: "E-mail",
  ucet: "Číslo účtu",
  cislo_smlouvy: "Číslo smlouvy",
  jine: "Něco jiného",
} as const;
export type TypUdaje = keyof typeof TYPY_UDAJU;
const typUdaje = z.enum(Object.keys(TYPY_UDAJU) as [TypUdaje, ...TypUdaje[]]);

const VELKA = /\p{Lu}/u;
const MALA = /\p{Ll}/u;

/** "Jana Nováková" → "Aaaa Aaaaaaaa", "855512/1234" → "999999/9999". */
export function tvar(hodnota: string, max = 60): string {
  return [...hodnota.slice(0, max)].map((z) => (/\d/.test(z) ? "9" : VELKA.test(z) ? "A" : MALA.test(z) ? "a" : z)).join("");
}

const ZNACKA = /\[[^\]\n]{1,80}\]/g;

/** Tvar celého řádku; značky v hranatých závorkách zůstávají čitelné, `kde` označí hlášený údaj. */
export function tvarRadku(radek: string, hodnota: string, max = 160): string {
  const maskuj = (kus: string) => {
    let out = "";
    let od = 0;
    for (const m of kus.matchAll(ZNACKA)) {
      out += tvar(kus.slice(od, m.index), Infinity) + m[0];
      od = m.index + m[0].length;
    }
    return out + tvar(kus.slice(od), Infinity);
  };
  const i = radek.indexOf(hodnota);
  const cele = i < 0 ? maskuj(radek) : `${maskuj(radek.slice(0, i))}⟦${tvar(hodnota)}⟧${maskuj(radek.slice(i + hodnota.length))}`;
  if (cele.length <= max) return cele;
  // Dlouhý řádek ořízneme kolem hlášeného místa.
  const stred = Math.max(0, cele.indexOf("⟦"));
  const od = Math.max(0, Math.min(stred - 60, cele.length - max));
  return cele.slice(od, od + max);
}

/**
 * Popisek je bezpečné vrátit doslova jen tehdy, když sám nevypadá jako jméno:
 * nejvýš pět slov, bez zavináče a nejvýš jedno slovo s velkým písmenem.
 */
export function bezpecnyPopisek(popisek: string | null | undefined): string | null {
  if (!popisek) return null;
  const p = popisek
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\d/g, "9")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[:\s]+$/, "");
  if (!p || p.length > 50 || p.includes("@")) return null;
  const slova = p.split(" ");
  if (slova.length > 5 || slova.filter((s) => VELKA.test(s[0])).length > 1) return null;
  return p;
}

/** Popisek před údajem na stejném řádku ("Zákonný zástupce: Jana Nová" → "Zákonný zástupce"). */
export function popisekPred(radek: string, hodnota: string): string | null {
  const i = radek.indexOf(hodnota);
  if (i <= 0) return null;
  const pred = radek.slice(0, i);
  const dvojtecka = pred.lastIndexOf(":");
  if (dvojtecka < 0) return null;
  // Popisek je poslední úsek před dvojtečkou, oddělený od předchozího textu mezerami nebo interpunkcí.
  const usek =
    pred
      .slice(0, dvojtecka)
      .split(/[,;|]|\s{2,}|\]/)
      .pop() ?? "";
  return bezpecnyPopisek(usek);
}

const POJISTOVNY: [RegExp, string][] = [
  [/allianz/i, "Allianz"],
  [/generali/i, "Generali Česká pojišťovna"],
  [/kooperativ/i, "Kooperativa"],
  [/čsob\s+pojišťovn/i, "ČSOB Pojišťovna"],
  [/\bnn\s+životní/i, "NN"],
  [/uniqa/i, "UNIQA"],
  [/česká\s+podnikatelská\s+pojišťovna|\bčpp\b/i, "ČPP"],
  [/komerční\s+pojišťovn/i, "Komerční pojišťovna"],
  [/metlife/i, "MetLife"],
  [/simplea/i, "Simplea"],
  [/pillow/i, "Pillow"],
  [/youplus/i, "Youplus"],
  [/mutumutu/i, "Mutumutu"],
  [/maxima\s+pojišťovn/i, "Maxima"],
  [/bnp\s+paribas\s+cardif|cardif/i, "Cardif"],
  [/direct\s+pojišťovn/i, "Direct"],
];
/** Hrubý odhad pojišťovny z textu, aby šlo hlášení z kroku 2 přiřadit ke správnému vzoru smlouvy. */
export function pojistovnaZTextu(text: string): string | null {
  const zacatek = text.slice(0, 6000);
  return POJISTOVNY.find(([vzor]) => vzor.test(zacatek))?.[1] ?? null;
}

/** Typy údajů, které se nabízejí po ručním skrytí. */
export const TYPY_PO_SKRYTI: [TypUdaje, string][] = [
  ["jmeno", "Jméno"],
  ["adresa", "Adresa"],
  ["rodne_cislo", "Rodné číslo"],
  ["telefon", "Telefon"],
  ["email", "E-mail"],
  ["ucet", "Číslo účtu"],
  ["jine", "Jiné"],
];

/** Jiné problémy s anonymizovaným textem, které může uživatel nahlásit. */
export const PROBLEMY = {
  zakryto_zbytecne: ["Odstranili jsme něco zbytečně", "Třeba název produktu nebo částku, kterou potřebujete vyhodnotit."],
  udaj_nezakryty: ["Osobní údaj zůstal nezakrytý", "Skryjte ho v textu, my se dozvíme jen typ údaje."],
  necitelny_text: ["Text je nečitelný nebo rozházený", "Například tabulky, ve kterých se rozpadly sloupce."],
  chybi_cast: ["Chybí část smlouvy", "Některé strany nebo tabulky se nenačetly."],
  jine: ["Něco jiného", ""],
} as const;
export type Problem = keyof typeof PROBLEMY;

/** Hlášení, které odchází z prohlížeče: ručně skrytý údaj, nebo jiný problém (jen zvolená možnost). */
export const HlaseniSchema = z.discriminatedUnion("zdroj", [
  z.object({
    zdroj: z.literal("skryti"),
    typ: typUdaje,
    tvar: z.string().max(60).nullable(),
    popisek: z.string().max(50).nullable(),
    radek: z.string().max(160).nullable(),
    vyskytu: z.number().int().min(0).max(999).nullable(),
    pojistovna: z.string().max(40).nullable(),
  }),
  z.object({
    zdroj: z.literal("hlaseni"),
    problem: z.enum(Object.keys(PROBLEMY) as [Problem, ...Problem[]]),
    pojistovna: z.string().max(40).nullable(),
  }),
]);
export type Hlaseni = z.infer<typeof HlaseniSchema>;
export type HlaseniSkryti = Extract<Hlaseni, { zdroj: "skryti" }>;

/** Hlášení o údaji, který uživatel ručně skryl. `text` je text před skrytím. */
export function hlaseniOSkryti(text: string, hodnota: string, typ: TypUdaje): HlaseniSkryti {
  const radek = text.split("\n").find((r) => r.includes(hodnota)) ?? "";
  return {
    zdroj: "skryti",
    typ,
    tvar: tvar(hodnota),
    popisek: popisekPred(radek, hodnota),
    radek: tvarRadku(radek, hodnota),
    vyskytu: text.split(hodnota).length - 1,
    pojistovna: pojistovnaZTextu(text),
  };
}

/** Co model hlásí u rozpoznání smlouvy: typ zbylého údaje a popisek, nikdy hodnotu. */
export const ZbyleUdajeSchema = z
  .array(
    z.object({
      typ: typUdaje,
      popisek: z.string().nullable().describe("Popisek nebo nadpis, u kterého údaj v textu stojí, např. 'Zákonný zástupce'. Nikdy samotný údaj."),
    }),
  )
  .describe("Osobní údaje fyzických osob, které v textu zůstaly neodstraněné. Prázdné pole, když žádné nezůstaly.");

// ---------- Pojistka před odesláním: místa, která stojí za kontrolu ----------

const PISMENA = "A-Za-zÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýž";
const JMENO = `[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]{2,}`;
const NENI_OSOBA = /produkt|tarif|pojiš[ťt]ovn|pojistitel|společnost|banka|program|variant|název|sídl|soud|pojištění|zapsan|mě(sto|na)|obec|stát/i;

const PODEZRELE: { typ: TypUdaje; vzor: RegExp; plati?: (m: RegExpMatchArray, radek: string) => boolean }[] = [
  { typ: "rodne_cislo", vzor: /\b\d{6}\s?\/\s?\d{3,4}\b/g },
  { typ: "email", vzor: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g },
  { typ: "ucet", vzor: /\b(?:\d{1,6}-)?\d{6,10}\s?\/\s?\d{4}\b/g },
  {
    typ: "telefon",
    vzor: /(?:\+420\s?)?\b\d{3}\s?\d{3}\s?\d{3}\b/g,
    // Devět číslic za sebou bývá i částka; tu poznáme podle měny nebo dalších číslic okolo.
    plati: (m, radek) => {
      const za = radek.slice(m.index! + m[0].length, m.index! + m[0].length + 6);
      const pred = radek.slice(Math.max(0, m.index! - 2), m.index!);
      return !/^\s?(Kč|CZK|,-|\d)/.test(za) && !/\d\s?$/.test(pred);
    },
  },
  {
    typ: "datum_narozeni",
    vzor: /(?:nar(?:ozen[íaý]?|\.)|datum\s+narození)[^\d\n]{0,12}(\d{1,2}\.\s?\d{1,2}\.\s?\d{4})/gi,
  },
  {
    typ: "jmeno",
    vzor: new RegExp(`([${PISMENA}. ]{3,40}):\\s*((?:${JMENO}\\s+){1,2}${JMENO})(?=\\s*(?:$|[,;(]|\\s{2,}))`, "g"),
    plati: (m) => !NENI_OSOBA.test(m[1]) && !NENI_OSOBA.test(m[2]),
  },
];

export interface Podezreni {
  typ: TypUdaje;
  /** Index řádku a pozice v něm. */
  radek: number;
  od: number;
  delka: number;
}

/** Najde v anonymizovaném textu místa, která by ještě mohla být osobním údajem. Nic nemění. */
export function podezrelaMista(text: string): Podezreni[] {
  const nalezy: Podezreni[] = [];
  text.split("\n").forEach((radek, i) => {
    // Značky po anonymizaci nahradíme mezerami, aby se v nich nic nehledalo a pozice zůstaly.
    const cisty = radek.replace(ZNACKA, (m) => " ".repeat(m.length));
    for (const { typ, vzor, plati } of PODEZRELE) {
      for (const m of cisty.matchAll(vzor)) {
        if (plati && !plati(m, cisty)) continue;
        // U vzorů s popiskem označíme jen samotný údaj (poslední skupinu).
        const udaj = m.length > 1 ? m[m.length - 1] : m[0];
        const od = m.index + m[0].lastIndexOf(udaj);
        if (nalezy.some((n) => n.radek === i && od < n.od + n.delka && n.od < od + udaj.length)) continue;
        nalezy.push({ typ, radek: i, od, delka: udaj.length });
      }
    }
  });
  return nalezy;
}
