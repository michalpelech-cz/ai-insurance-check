/**
 * Věcná schémata v průvodcích (zadání docs/schema/zadani-vyvoj-schemata.md). Texty jsou doslova
 * z předloh v docs/schema; článek se nemění, schéma se vkládá při sestavení na určené místo.
 * Jen HTML a CSS: text je v DOMu, pořadí odpovídá čtení, šipky jsou ozdoba.
 */
import type { Cast } from "./clanek";
import { esc } from "./markdown";

interface Uzel {
  nadpis: string;
  radky?: string[];
  /** Odkaz na paragraf, menším písmem. */
  par?: string;
  druh?: "otazka" | "vysledek" | "start";
}
type Prvek = Uzel | { vetve: Uzel[] };
interface Otazka {
  uzel: Uzel;
  /** Odpověď, která strom ukončí, a její výsledek. Druhá odpověď vede dál. */
  konec: { odpoved: "Ano" | "Ne"; vysledek: string };
}
type Telo =
  | { typ: "kroky"; kroky: Uzel[] }
  | { typ: "tok"; prvky: Prvek[] }
  | { typ: "vodopad"; pruhy: Uzel[] }
  | { typ: "sloupce"; sloupce: { nadpis: string; par?: string; prvky: Prvek[]; poznamka?: string }[] }
  | { typ: "strom"; start: string; otazky: Otazka[]; vysledek: Uzel; poznamka: string };

export interface Schema {
  id: string;
  aria: string;
  popisek: string;
  telo: Telo;
  /** Doplněk pod schématem (hotové HTML): varovný pruh, odkaz, výzva. */
  pod?: string;
}
type Misto = "zacatek" | "konec" | "predTabulkou" | "predSeznamem" | "zaSeznamem";
interface Umisteni {
  /** Začátek nadpisu druhé úrovně, ke kterému schéma patří. */
  h2: string;
  kde: Misto;
  schema: Schema;
}

const DODANENI = "/pruvodce/zruseni-zivotniho-pojisteni-a-dodaneni";
const sipka = (trida = "") => `<span class="sch-arrow${trida}" aria-hidden="true"><i data-i="arrow-down" data-s="18"></i></span>`;
const odkazPod = (text: string, adresa: string) => `<a class="sch-link" href="${adresa}">${esc(text)}<i data-i="arrow-right" data-s="16"></i></a>`;

const uzel = (u: Uzel, znacka = "div") =>
  `<${znacka} class="sch-node${u.druh ? ` sch-node--${u.druh}` : ""}"><b>${esc(u.nadpis)}</b>${(u.radky ?? []).map((r) => `<span>${esc(r)}</span>`).join("")}${
    u.par ? `<small>${esc(u.par)}</small>` : ""
  }</${znacka}>`;

function tok(prvky: Prvek[]): string {
  return `<ol class="sch-flow">${prvky
    .map((p, i) => {
      // Šipka z větví vychází z poslední větve, která v toku pokračuje.
      const predchozi = prvky[i - 1];
      const zVetvi = predchozi && "vetve" in predchozi ? " sch-arrow--last" : "";
      const obsah = "vetve" in p ? `<ul class="sch-branches sch-branches--${p.vetve.length}">${p.vetve.map((v) => uzel(v, "li")).join("")}</ul>` : uzel(p);
      return `<li>${i ? sipka(zVetvi) : ""}${obsah}</li>`;
    })
    .join("")}</ol>`;
}

function telo(t: Telo): string {
  switch (t.typ) {
    case "kroky":
      return `<ol class="sch-steps">${t.kroky
        .map(
          (k, i) =>
            `<li><span class="sch-no" aria-hidden="true">${i + 1}</span><div class="sch-step"><b>${esc(k.nadpis)}</b>${(k.radky ?? []).map((r) => `<span>${esc(r)}</span>`).join("")}</div></li>`,
        )
        .join("")}</ol>`;
    case "tok":
      return tok(t.prvky);
    case "vodopad":
      return `<ol class="sch-fall">${t.pruhy.map((p) => uzel(p, "li")).join("")}</ol>`;
    case "sloupce":
      return `<div class="sch-cols">${t.sloupce
        .map(
          (s) =>
            `<div class="sch-col"><p class="sch-col-h"><b>${esc(s.nadpis)}</b>${s.par ? `<small>${esc(s.par)}</small>` : ""}</p>${tok(s.prvky)}${
              s.poznamka ? `<p class="sch-col-note">${esc(s.poznamka)}</p>` : ""
            }</div>`,
        )
        .join("")}</div>`;
    case "strom":
      return `<div class="sch-tree">${uzel({ nadpis: t.start, druh: "start" })}<ol class="sch-questions">${t.otazky
        .map((o) => {
          const dal = o.konec.odpoved === "Ano" ? "Ne" : "Ano";
          return `<li>${sipka()}${uzel(o.uzel)}<p class="sch-exit"><span class="sch-ans">${o.konec.odpoved}</span><span class="sch-arrow sch-arrow--side" aria-hidden="true"><i data-i="arrow-right" data-s="18"></i></span><span class="sch-tag sch-tag--ok">${esc(
            o.konec.vysledek,
          )}</span></p><p class="sch-next"><span class="sch-ans">${dal}</span></p></li>`;
        })
        .join("")}</ol>${sipka()}${uzel(t.vysledek)}<p class="sch-strip sch-strip--warn">${esc(t.poznamka)}</p></div>`;
  }
}

/** Celé schéma: <figure> s popiskem a odkazem na upozornění článku. */
export function schema(s: Schema): string {
  return `<figure class="sch sch--${s.telo.typ}" id="${s.id}" role="figure" aria-label="${esc(s.aria)}">
            ${telo(s.telo)}${s.pod ? `\n            <div class="sch-under">${s.pod}</div>` : ""}
            <figcaption>${esc(s.popisek)} <a href="#upozorneni">Obecný přehled, ne právní, daňová ani finanční rada.</a></figcaption>
          </figure>`;
}

export const SCHEMATA: Record<string, Umisteni[]> = {
  "zruseni-zivotniho-pojisteni-a-dodaneni": [
    {
      h2: "Kdy při zrušení životního pojištění musíte dodaňovat",
      kde: "konec",
      schema: {
        id: "schema-dodaneni",
        aria: "Rozhodovací strom: zda se při předčasném zrušení životního pojištění dodaňuje",
        popisek: "Musím při zrušení životního pojištění dodaňovat? Orientační rozhodovací strom podle § 15b zákona o daních z příjmů.",
        telo: {
          typ: "strom",
          start: "Rušíte životní pojištění nebo z něj vybíráte peníze",
          otazky: [
            {
              uzel: { nadpis: "Uplatňovali jste odpočet nebo přispíval zaměstnavatel v posledních 10 letech?", druh: "otazka" },
              konec: { odpoved: "Ne", vysledek: "Nemáte co dodaňovat" },
            },
            {
              uzel: {
                nadpis: "Splněny obě podmínky?",
                radky: ["věk: rok dosažení 60 let", "doba: 60 měs. smlouvy do 31. 12. 2023, 120 měs. smlouvy od 1. 1. 2024"],
                druh: "otazka",
              },
              konec: { odpoved: "Ano", vysledek: "Nedodaňuje se" },
            },
            {
              uzel: {
                nadpis: "Výjimka?",
                radky: ["invalidita 3. stupně · smrt poplatníka", "přímý převod všech prostředků na produkt stejného druhu"],
                druh: "otazka",
              },
              konec: { odpoved: "Ano", vysledek: "Nedodaňuje se" },
            },
          ],
          vysledek: {
            nadpis: "Dodaňuje se:",
            radky: ["vlastní odpočty za 10 předchozích období → § 10", "příspěvky zaměstnavatele za běžný rok + 10 let → § 6"],
            druh: "vysledek",
          },
          poznamka: "Při § 6: daňové přiznání vždy a oznámení zaměstnavateli do konce měsíce",
        },
        pod: odkazPod("Spočítat dodanění", "#kalkulacka-dodaneni"),
      },
    },
  ],
  "zivotni-pojisteni-a-dane": [
    {
      h2: "Kolik lze odečíst",
      kde: "konec",
      schema: {
        id: "schema-danove-vyhody",
        aria: "Srovnání vlastního odpočtu do 48 000 Kč ročně a příspěvku zaměstnavatele do 50 000 Kč ročně",
        popisek:
          "Dvě daňové výhody: vlastní odpočet pojistného a osvobozený příspěvek zaměstnavatele. Limity platí společně pro všechny produkty spoření na stáří a pojištění dlouhodobé péče.",
        telo: {
          typ: "sloupce",
          sloupce: [
            {
              nadpis: "Vlastní odpočet",
              par: "§ 15",
              prvky: [
                { nadpis: "Platíte pojistné sami" },
                { nadpis: "Odpočet od základu daně", radky: ["max. 48 000 Kč za rok", "společně za všechny produkty"] },
                { nadpis: "Jak uplatnit", druh: "otazka" },
                {
                  vetve: [
                    { nadpis: "Roční zúčtování u zaměstnavatele:", radky: ["potvrzení pojišťovny do 15. února"] },
                    { nadpis: "Vlastní daňové přiznání:", radky: ["potvrzení jako příloha"] },
                  ],
                },
              ],
              poznamka: "Jde o odpočet ze základu daně, ne slevu na dani.",
            },
            {
              nadpis: "Příspěvek zaměstnavatele",
              par: "§ 6",
              prvky: [{ nadpis: "Přispívá zaměstnavatel" }, { nadpis: "Osvobozeno od daně", radky: ["max. 50 000 Kč za rok", "společně za všechny produkty"] }],
            },
          ],
        },
        pod: `<p class="sch-strip sch-strip--warn"><b>Při předčasném zrušení se dodaňuje</b> § 10 a § 6 – viz <a href="${DODANENI}">průvodce o dodanění</a></p>`,
      },
    },
  ],
  "rizikove-vs-investicni-zivotni-pojisteni": [
    {
      h2: "Přehled rozdílů: rizikové vs. investiční životní pojištění",
      kde: "predTabulkou",
      schema: {
        id: "schema-kam-jde-platba",
        aria: "Dva sloupce: u rizikového pojištění jde platba na rizika a náklady, u investičního i do fondů",
        popisek: "Kam jde měsíční platba u rizikového a u investičního životního pojištění. Poměr částí se liší podle smlouvy.",
        telo: {
          typ: "sloupce",
          sloupce: [
            {
              nadpis: "Rizikové životní pojištění",
              prvky: [
                { nadpis: "Měsíční platba", druh: "start" },
                { nadpis: "Krytí rizik a náklady pojišťovny" },
                { vetve: [{ nadpis: "Při ukončení: odkupné zpravidla nevzniká" }, { nadpis: "Odpočet od základu daně: ne" }] },
              ],
            },
            {
              nadpis: "Investiční životní pojištění",
              prvky: [
                { nadpis: "Měsíční platba", druh: "start" },
                {
                  vetve: [
                    { nadpis: "Krytí rizik" },
                    { nadpis: "Poplatky dle sazebníku", radky: ["vč. počátečních nákladů"] },
                    { nadpis: "Investice do fondů" },
                  ],
                },
                { nadpis: "Hodnota účtu kolísá", radky: ["výnos není zaručen", "investiční riziko nese pojistník"] },
                { nadpis: "Při ukončení: odkupné", radky: ["při splnění podmínek"] },
              ],
            },
          ],
        },
      },
    },
  ],
  "investicni-zivotni-pojisteni": [
    {
      h2: "Jak se platba dělí: rizika, poplatky a investice",
      kde: "zaSeznamem",
      schema: {
        id: "schema-rozpad-platby",
        aria: "Platba IŽP se dělí na rizika, poplatky a investice; z investic vzniká hodnota účtu a z ní odkupné",
        popisek: "Jak se dělí platba u investičního životního pojištění a co z ní zbude při předčasném ukončení. Poměr najdete ve své smlouvě a sazebníku.",
        telo: {
          typ: "tok",
          prvky: [
            { nadpis: "Měsíční platba", druh: "start" },
            { vetve: [{ nadpis: "Krytí rizik" }, { nadpis: "Poplatky dle sazebníku" }, { nadpis: "Investice do fondů" }] },
            { nadpis: "Hodnota vašeho účtu" },
            { nadpis: "Odkupné při předčasném ukončení:", radky: ["může být nižší než hodnota účtu"] },
            { nadpis: "Nárok: běžné pojistné za min. 2 roky", radky: ["výše na žádost do 1 měsíce", "výplata do 3 měsíců od žádosti"] },
          ],
        },
        pod: `<div class="sch-box"><b>Ve výpisu najděte tři čísla:</b><ul><li>celkem zaplaceno</li><li>z toho rizika a poplatky</li><li>dnes na účtu</li></ul></div>`,
      },
    },
  ],
  "vypoved-zivotniho-pojisteni": [
    {
      h2: "Proč nerušit starou smlouvu, dokud není přijatá nová",
      kde: "konec",
      schema: {
        id: "schema-poradi-kroku",
        aria: "Čtyři kroky – nová smlouva, přijetí, porovnání, výpověď staré",
        popisek: "Jak zrušit životní pojištění, abyste nezůstali bez krytí.",
        telo: {
          typ: "kroky",
          kroky: [
            { nadpis: "Sjednejte novou smlouvu" },
            { nadpis: "Počkejte na přijetí a začátek platnosti" },
            { nadpis: "Porovnejte krytí, výluky a čekací doby" },
            { nadpis: "Teprve pak vypovězte starou" },
          ],
        },
      },
    },
    {
      h2: "Výpověď životního pojištění a další způsoby ukončení: lhůty podle zákona",
      kde: "predTabulkou",
      schema: {
        id: "schema-zpusoby-ukonceni",
        aria: "Šest způsobů ukončení s lhůtami",
        popisek: "Cesty k ukončení smlouvy a jejich lhůty podle občanského zákoníku.",
        telo: {
          typ: "tok",
          prvky: [
            { nadpis: "Chci smlouvu ukončit", druh: "start" },
            {
              vetve: [
                { nadpis: "Výpověď do 2 měsíců od uzavření", radky: ["8denní výpovědní doba"], par: "§ 2805 a)" },
                { nadpis: "Výpověď s běžným pojistným", radky: ["ke konci pojistného období", "doručit min. 6 týdnů předem"], par: "§ 2807" },
                { nadpis: "Výpověď po oznámení pojistné události", radky: ["do 3 měsíců, měsíční výpovědní doba"], par: "§ 2805 b)" },
                { nadpis: "Odstoupení", radky: ["do 30 dnů"], par: "§ 2808 odst. 3" },
                { nadpis: "Dohoda s pojišťovnou", par: "§ 2802" },
                { nadpis: "Žádost o odkupné", radky: ["výplata do 3 měsíců, pojištění zaniká"], par: "§ 2842" },
              ],
            },
          ],
        },
        pod: `<p class="sch-strip sch-strip--warn"><b>Pozor: přestat platit není výpověď</b> zánik až po upomínce a lhůtě min. 1 měsíc · § 2804</p>`,
      },
    },
  ],
  "odkupne-zivotni-pojisteni": [
    {
      h2: "Proč může být odkupné nižší",
      kde: "predSeznamem",
      schema: {
        id: "schema-proc-nizsi",
        aria: "Zaplacené pojistné se zmenšuje o rizika a poplatky, počáteční náklady, srážky při předčasném zrušení a kolísání investic",
        popisek: "Proč může být odkupné nižší než součet zaplaceného pojistného. Důvody podle Ministerstva financí.",
        telo: {
          typ: "vodopad",
          pruhy: [
            { nadpis: "Součet zaplaceného pojistného", druh: "start" },
            { nadpis: "− krytí rizik a poplatky", radky: ["ochrana, kterou jste měli"] },
            { nadpis: "− počáteční náklady", radky: ["placené předem"] },
            { nadpis: "± kolísání investic", radky: ["zhodnocení není garantované"] },
            { nadpis: "Hodnota účtu", druh: "start" },
            { nadpis: "− při předčasném zrušení", radky: ["může být vyplaceno méně"] },
            { nadpis: "Odkupné", druh: "vysledek" },
          ],
        },
        pod: `<p class="sch-note">U rizikového pojištění odkupné zpravidla nevzniká – viz <a href="/pruvodce/rizikove-vs-investicni-zivotni-pojisteni">Rizikové vs. investiční životní pojištění</a>.</p>`,
      },
    },
  ],
  "kontrola-zivotniho-pojisteni": [
    {
      h2: "Jak projít smlouvu s Finkontrolkou",
      kde: "zacatek",
      schema: {
        id: "schema-anonymni-kontrola",
        aria: "Čtyři kroky: nahrát PDF, odstranění údajů v prohlížeči, kontrola textu a odeslání, výsledek",
        popisek: "Jak probíhá anonymní kontrola: osobní údaje se odstraní ve vašem prohlížeči ještě před odesláním.",
        telo: {
          typ: "kroky",
          kroky: [
            { nadpis: "Nahrajete PDF smlouvy", radky: ["bez registrace"] },
            { nadpis: "Osobní údaje se odstraní ve vašem prohlížeči", radky: ["z rodného čísla jen věk a pohlaví"] },
            { nadpis: "Text si prohlédnete", radky: ["můžete skrýt další údaje", "odejde až po kliknutí"] },
            { nadpis: "Výsledek: každé riziko vs. minimum a optimum", radky: ["ke stažení v PDF"] },
          ],
        },
        pod: odkazPod("Zkontrolovat smlouvu", "/#nahrat"),
      },
    },
  ],
};

/** Části článku jako HTML, se schématy vloženými na místa podle zadání. Když místo v článku chybí, sestavení spadne. */
export function seSchematy(slug: string, casti: Cast[], vykresli: (c: Cast) => string): string[] {
  const pred = new Map<number, string[]>();
  for (const u of SCHEMATA[slug] ?? []) {
    const zacatek = casti.findIndex((c) => c.typ === "nadpis" && c.uroven === 2 && c.text.replace(/\s/g, " ").startsWith(u.h2));
    if (zacatek < 0) throw new Error(`Schéma ${u.schema.id}: v článku ${slug} chybí nadpis „${u.h2}“.`);
    const dalsi = casti.findIndex((c, i) => i > zacatek && (c.typ === "otazky" || (c.typ === "nadpis" && c.uroven === 2)));
    const konec = dalsi < 0 ? casti.length : dalsi;
    const prvni = (typ: "tabulka" | "seznam") => {
      const i = casti.findIndex((c, j) => j > zacatek && j < konec && c.typ === typ);
      if (i < 0) throw new Error(`Schéma ${u.schema.id}: v oddílu „${u.h2}“ článku ${slug} chybí ${typ}.`);
      return i;
    };
    const kam =
      u.kde === "zacatek"
        ? zacatek + 1
        : u.kde === "konec"
          ? konec
          : u.kde === "predTabulkou"
            ? prvni("tabulka")
            : u.kde === "predSeznamem"
              ? prvni("seznam")
              : prvni("seznam") + 1;
    pred.set(kam, [...(pred.get(kam) ?? []), schema(u.schema)]);
  }
  const html = casti.flatMap((c, i) => [...(pred.get(i) ?? []), vykresli(c)]);
  return [...html, ...(pred.get(casti.length) ?? [])];
}
