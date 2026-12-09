/**
 * Načtení článku ze souboru v docs/clanky. Soubor má tři části oddělené čarou:
 * metadata s osnovou, text článku a zdroje s poznámkami. Poznámky pro SEO se na web nedostanou.
 */
import { type Blok, bloky, holyText, kotva } from "./markdown";

export interface Vyzva {
  nadpis: string;
  text: string;
  tlacitko: string;
  adresa: string;
}
/** Část článku: běžný blok, výzva ke kontrole, nebo místo, kam patří časté otázky. */
export type Cast = Blok | { typ: "vyzva"; vyzva: Vyzva } | { typ: "otazky" };

export interface Clanek {
  slug: string;
  kategorie: string;
  /** Shrnutí „Ve zkratce“ po větách. */
  zkratka: string[];
  /** Karta na homepage: krátký štítek, nadpis a jedna věta. */
  karta: { stitek: string; nadpis: string; popisek: string };
  title: string;
  popis: string;
  h1: string;
  /** První odstavec: jednovětá odpověď na dotaz. */
  perex: string;
  telo: Cast[];
  otazky: { otazka: string; odpoved: Blok[] }[];
  zdroje: string[];
  /** Datum poslední úpravy, jak je v článku („9. 12. 2026“), a totéž pro strukturovaná data. */
  datum: string;
  datumIso: string;
  minut: number;
  /** Nadpisy druhé úrovně pro obsah článku. */
  obsah: { text: string; kotva: string }[];
}

const pole = (zdroj: string, nazev: string): string => {
  const nalez = new RegExp(`^- \\*\\*${nazev}:\\*\\*\\s*(.+)$`, "m").exec(zdroj);
  if (!nalez) throw new Error(`V článku chybí údaj „${nazev}“.`);
  // Copywriter za title a popis připisuje počet znaků v závorce.
  return nalez[1].replace(/\s*\(\d+\sznaků\)\s*$/, "").trim();
};

function vyzva(text: string): Vyzva | null {
  const nalez = /^\*\*([^*]+)\*\*\s*(.*?)\s*\[([^\]]+)\]\(([^)\s]+)\)\s*$/.exec(text);
  return nalez ? { nadpis: nalez[1].trim(), text: nalez[2].trim(), tlacitko: nalez[3].trim(), adresa: nalez[4] } : null;
}

const slova = (b: Cast): number => {
  const text =
    b.typ === "nadpis" || b.typ === "odstavec" || b.typ === "citace"
      ? b.text
      : b.typ === "seznam"
        ? b.polozky.join(" ")
        : b.typ === "tabulka"
          ? b.radky.flat().join(" ")
          : b.typ === "vyzva"
            ? `${b.vyzva.nadpis} ${b.vyzva.text}`
            : "";
  return holyText(text).split(/\s+/).filter(Boolean).length;
};

export function nactiClanek(slug: string, zdroj: string): Clanek {
  const casti = zdroj.split(/^---\s*$/m);
  if (casti.length < 3) throw new Error(`Článek ${slug} nemá očekávané tři části oddělené čarou.`);
  const [hlava, text, pata] = casti;
  if (pole(hlava, "Doporučená URL") !== `/pruvodce/${slug}`) throw new Error(`Adresa v článku ${slug} neodpovídá názvu souboru.`);

  const vse = bloky(text);
  const [prvni, druhy, ...zbytek] = vse;
  if (prvni?.typ !== "nadpis" || prvni.uroven !== 1 || druhy?.typ !== "odstavec") throw new Error(`Článek ${slug} musí začínat nadpisem a jednou větou.`);
  if (prvni.text !== pole(hlava, "H1")) throw new Error(`Nadpis článku ${slug} se liší od údaje H1 v metadatech.`);

  // Shrnutí „Ve zkratce“ stojí hned za úvodní větou; na stránce má vlastní rámeček.
  const zkratka: string[] = [];
  if (zbytek[0]?.typ === "nadpis" && zbytek[0].text === "Ve zkratce" && zbytek[1]?.typ === "odstavec") {
    zkratka.push(...zbytek[1].text.split(/(?<=[.?!])\s+(?=\p{Lu})/u));
    zbytek.splice(0, 2);
  }

  let datum = "";
  const telo: Cast[] = [];
  const otazky: Clanek["otazky"] = [];
  let vOtazkach = false;
  for (const b of zbytek) {
    if (b.typ === "odstavec" && /^Aktualizováno:/.test(b.text)) {
      datum = b.text.replace(/^Aktualizováno:\s*/, "").trim();
      continue;
    }
    if (b.typ === "citace") {
      const v = vyzva(b.text);
      if (v) {
        telo.push({ typ: "vyzva", vyzva: v });
        vOtazkach = false;
        continue;
      }
    }
    if (b.typ === "nadpis" && b.uroven === 2) {
      vOtazkach = b.text === "Časté otázky";
      if (vOtazkach) {
        telo.push({ typ: "otazky" });
        continue;
      }
    }
    if (!vOtazkach) telo.push(b);
    else if (b.typ === "nadpis" && b.uroven === 3) otazky.push({ otazka: b.text, odpoved: [] });
    else if (b.typ !== "nadpis") otazky.at(-1)?.odpoved.push(b);
  }
  const cislaData = /^(\d{1,2})\.\s(\d{1,2})\.\s(\d{4})$/.exec(datum);
  if (!cislaData) throw new Error(`V článku ${slug} chybí řádek „Aktualizováno: den. měsíc. rok“.`);
  const [, den, mesic, rok] = cislaData;

  const zdroje = bloky(pata.split(/^## Poznámky/m)[0])
    .filter((b): b is Extract<Blok, { typ: "seznam" }> => b.typ === "seznam")
    .flatMap((b) => b.polozky);

  const pocetSlov =
    [druhy, { typ: "odstavec" as const, text: zkratka.join(" ") }, ...telo].reduce((s, b) => s + slova(b), 0) +
    otazky.reduce((s, o) => s + o.odpoved.reduce((x, b) => x + slova(b), 0), 0);
  const obsah = telo
    .filter((b): b is Extract<Blok, { typ: "nadpis" }> => b.typ === "nadpis" && b.uroven === 2)
    .map((b) => ({ text: b.text, kotva: kotva(b.text) }));
  if (otazky.length) obsah.push({ text: "Časté otázky", kotva: "caste-otazky" });

  return {
    slug,
    kategorie: pole(hlava, "Kategorie"),
    zkratka,
    karta: { stitek: pole(hlava, "Štítek na kartě \\(HP\\)"), nadpis: pole(hlava, "Nadpis karty \\(HP\\)"), popisek: pole(hlava, "Popisek karty \\(HP\\)") },
    title: pole(hlava, "Title"),
    popis: pole(hlava, "Meta description"),
    h1: prvni.text,
    perex: druhy.text,
    telo,
    otazky,
    zdroje,
    datum,
    datumIso: `${rok}-${mesic.padStart(2, "0")}-${den.padStart(2, "0")}`,
    minut: Math.max(1, Math.round(pocetSlov / 200)),
    obsah,
  };
}
