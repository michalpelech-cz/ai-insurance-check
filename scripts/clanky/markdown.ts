/**
 * Malý převodník Markdownu pro články. Umí jen to, co články používají:
 * nadpisy, odstavce, seznamy, citace, tabulky, tučné písmo a odkazy.
 * Cokoli jiného projde jako obyčejný text, značky HTML se nikdy nepřebírají.
 */

export type Blok =
  | { typ: "nadpis"; uroven: number; text: string }
  | { typ: "odstavec"; text: string }
  | { typ: "seznam"; cislovany: boolean; polozky: string[] }
  | { typ: "citace"; text: string }
  | { typ: "tabulka"; hlavicka: string[]; radky: string[][] }
  | { typ: "cara" };

const WEB = "https://finkontrolka.cz";

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Odkazy na vlastní web jsou relativní, cizí se otevírají v novém okně. Jiné adresy než http(s) a vlastní cesty se nepřebírají. */
function odkaz(text: string, adresa: string): string {
  const vlastni = adresa.startsWith(WEB) ? adresa.slice(WEB.length) || "/" : adresa;
  if (vlastni.startsWith("/")) return `<a href="${esc(vlastni)}">${text}</a>`;
  if (!/^https:\/\//.test(adresa)) return text;
  return `<a href="${esc(adresa)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
}

/** Text uvnitř bloku: odkazy a tučné písmo. */
export function radek(text: string): string {
  return esc(text)
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]+)\]\(([^()\s]+(?:\([^()\s]*\))?[^()\s]*)\)/g, (_, popis: string, adresa: string) => odkaz(popis, adresa.replace(/&amp;/g, "&")));
}

/** Čistý text bez značek, pro popisky a strukturovaná data. */
export function holyText(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\(([^()\s]+(?:\([^()\s]*\))?[^()\s]*)\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/[ \t\r\n]+/g, " ")
    .trim();
}

const bunky = (r: string) =>
  r
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((b) => b.trim());

export function bloky(zdroj: string): Blok[] {
  const radky = zdroj.replace(/<!--[\s\S]*?-->/g, "").split("\n");
  const vysledek: Blok[] = [];
  let i = 0;
  while (i < radky.length) {
    const r = radky[i];
    if (!r.trim()) {
      i++;
      continue;
    }
    const nadpis = /^(#{1,4})\s+(.*)$/.exec(r);
    if (nadpis) {
      vysledek.push({ typ: "nadpis", uroven: nadpis[1].length, text: nadpis[2].trim() });
      i++;
    } else if (/^---+\s*$/.test(r)) {
      vysledek.push({ typ: "cara" });
      i++;
    } else if (r.startsWith(">")) {
      const cast: string[] = [];
      for (; i < radky.length && radky[i].startsWith(">"); i++) cast.push(radky[i].replace(/^>\s?/, ""));
      vysledek.push({ typ: "citace", text: cast.join(" ").trim() });
    } else if (r.trim().startsWith("|")) {
      const cast: string[] = [];
      for (; i < radky.length && radky[i].trim().startsWith("|"); i++) cast.push(radky[i]);
      const [hlavicka, , ...telo] = cast;
      vysledek.push({ typ: "tabulka", hlavicka: bunky(hlavicka), radky: telo.map(bunky) });
    } else if (/^\s*([-*]|\d+\.)\s+/.test(r)) {
      const cislovany = /^\s*\d+\./.test(r);
      const polozky: string[] = [];
      for (; i < radky.length && /^\s*([-*]|\d+\.)\s+/.test(radky[i]); i++) polozky.push(radky[i].replace(/^\s*([-*]|\d+\.)\s+/, "").trim());
      vysledek.push({ typ: "seznam", cislovany, polozky });
    } else {
      const cast: string[] = [];
      for (; i < radky.length && radky[i].trim() && !/^(#{1,4}\s|>|\s*([-*]|\d+\.)\s+|---+\s*$)/.test(radky[i]) && !radky[i].trim().startsWith("|"); i++)
        cast.push(radky[i].trim());
      vysledek.push({ typ: "odstavec", text: cast.join(" ") });
    }
  }
  return vysledek;
}

/** Kotva nadpisu: malá písmena bez diakritiky, slova spojená pomlčkou. */
export function kotva(text: string): string {
  return holyText(text)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
