import type { Contract, Coverage, Person } from "./schema";

/** Jeden řádek přehledu: konkrétní pojištění ze smlouvy, nebo riziko, které sjednané není. */
export interface Polozka {
  nadpis: string;
  /** Drobný text pod nadpisem: název podle smlouvy nebo upřesnění. */
  pod: string;
  /** Pozice pojištění ve smlouvě; null u řádku „není sjednána“. */
  index: number | null;
  /** Štítek, když pojištění platí jinou dobu než zbytek smlouvy. */
  vyjimka: string | null;
}

export interface Skupina {
  nadpis: string;
  /** Text pod nadpisem skupiny s jediným pojištěním. */
  pod: string;
  /** Co stojí vpravo v hlavičce: součet, nebo popis („2 varianty“, „podle stupně“). */
  souhrn: { castka: number; jednotka: Coverage["jednotka"] } | { text: string } | null;
  /** Skupina s jediným pojištěním má právě jednu položku a vykreslí se jako jeden řádek. */
  polozky: Polozka[];
  jedina: boolean;
}

export interface PrehledOsoby {
  skupiny: Skupina[];
  /** Připojištění, která do hodnocení nevstupují. */
  nehodnocene: Polozka[];
}

const STUPNE = ["I.", "II.", "III."];
const NAZVY: Record<string, string> = {
  smrt: "Smrt",
  invalidita: "Invalidita",
  zavazna_onemocneni: "Závažná onemocnění",
  pracovni_neschopnost: "Pracovní neschopnost",
  trvale_nasledky: "Trvalé následky úrazu",
  denni_odskodne: "Denní odškodné",
  hospitalizace: "Hospitalizace",
};
const PORADI = Object.keys(NAZVY);

const klic = (p: Coverage) => (p.kryjeSmrt ? "smrt" : p.invaliditaStupne.length ? "invalidita" : p.typ);
const stupne = (p: Coverage) => [...new Set(p.invaliditaStupne)].filter((s) => s >= 1 && s <= 3).sort((a, b) => a - b);

/** „I., II. a III.“ */
function vycet(casti: string[]): string {
  return casti.length < 2 ? casti.join("") : `${casti.slice(0, -1).join(", ")} a ${casti[casti.length - 1]}`;
}
const popisStupnu = (s: number[]) => vycet(s.map((x) => STUPNE[x - 1]));
const stejne = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** U trvalých následků rozliší varianty podle progrese a hranice plnění, když je název uvádí. */
function varianta(nazev: string): string {
  const progrese = nazev.match(/progres[a-zíi]*\s*(\d+)\s*%/i)?.[1];
  const od = nazev.match(/\bod\s+(\d+(?:[.,]\d+)?)\s*%/i)?.[1];
  const casti = [progrese ? `Progrese ${progrese} %` : "", od ? `od ${od.replace(".", ",")} %` : ""].filter(Boolean);
  return casti.join(", ");
}

/** Pojistná doba, kterou má většina pojištění ve smlouvě; vůči ní se značí výjimky. */
export function spolecnaDoba(c: Contract): string | null {
  const pocty = new Map<string, number>();
  for (const o of c.osoby) for (const p of o.pojisteni) if (p.doba) pocty.set(p.doba, (pocty.get(p.doba) ?? 0) + 1);
  let nej: string | null = null;
  for (const [doba, n] of pocty) if (nej === null || n > pocty.get(nej)!) nej = doba;
  return nej;
}

/**
 * Seskupí pojištění jedné osoby podle rizika, aby se dala porovnat se smlouvou:
 * jedno pojištění je jeden řádek, víc pojištění téhož rizika tvoří skupinu.
 * `forma` vrací text o pevné nebo klesající částce.
 */
export function prehledOsoby(o: Person, spolecna: string | null, forma: (p: Coverage) => string): PrehledOsoby {
  const polozka = (p: Coverage, index: number, nadpis: string, pod: string): Polozka => ({
    nadpis,
    pod,
    index,
    vyjimka: p.doba && spolecna && p.doba !== spolecna ? p.doba : null,
  });
  const soucet = (ps: Coverage[]): Skupina["souhrn"] =>
    ps.every((p) => p.jednotka === ps[0].jednotka)
      ? { castka: ps.reduce((s, p) => s + p.castka, 0), jednotka: ps[0].jednotka }
      : { text: pocetVariant(ps.length) };
  const pocetVariant = (n: number) => `${n} ${n < 5 ? "varianty" : "variant"}`;
  const s = (p: Coverage) => o.pojisteni.indexOf(p);

  // Dítě: všechna pojištění v jedné skupině, sčítají se jen jednorázové částky.
  if (o.role === "dite") {
    if (!o.pojisteni.length) return { skupiny: [], nehodnocene: [] };
    const jednorazove = o.pojisteni.filter((p) => p.jednotka === "jednorazove");
    return {
      skupiny: [
        {
          nadpis: "Úrazy a nemoci dítěte",
          pod: "",
          souhrn: jednorazove.length ? { castka: jednorazove.reduce((a, p) => a + p.castka, 0), jednotka: "jednorazove" } : null,
          polozky: o.pojisteni.map((p, i) => polozka(p, i, p.nazev, p.klesajici ? forma(p) : "")),
          jedina: false,
        },
      ],
      nehodnocene: [],
    };
  }

  const podle = new Map<string, Coverage[]>();
  for (const p of o.pojisteni) {
    const k = klic(p);
    podle.set(k, [...(podle.get(k) ?? []), p]);
  }
  const skupiny: Skupina[] = [];
  for (const k of PORADI) {
    const ps = podle.get(k);
    if (!ps) {
      // Hlavní rizika, která ve smlouvě nejsou vůbec, v přehledu zůstávají vidět.
      if (["smrt", "invalidita", "zavazna_onemocneni", "pracovni_neschopnost"].includes(k)) {
        skupiny.push({ nadpis: NAZVY[k], pod: "není sjednáno", souhrn: null, polozky: [], jedina: true });
      }
      continue;
    }
    const chybejici = k === "invalidita" ? [3, 2, 1].filter((x) => !ps.some((p) => p.invaliditaStupne.includes(x))) : [];

    if (ps.length === 1 && !chybejici.length) {
      const p = ps[0];
      const nadpis =
        k === "invalidita"
          ? `Invalidita ${popisStupnu(stupne(p))} stupně`
          : k === "smrt" && p.invaliditaStupne.length
            ? `Smrt a invalidita ${popisStupnu(stupne(p))} stupně`
            : NAZVY[k];
      const pod = [forma(p), stejne(p.nazev, nadpis) ? "" : p.nazev].filter(Boolean).join(" · ");
      skupiny.push({
        nadpis,
        pod,
        souhrn: { castka: p.castka, jednotka: p.jednotka },
        polozky: [polozka(p, s(p), nadpis, pod)],
        jedina: true,
      });
      continue;
    }

    let polozky: Polozka[];
    let souhrn: Skupina["souhrn"];
    if (k === "invalidita") {
      const serazene = [...ps].sort((a, b) => Math.max(...stupne(b)) - Math.max(...stupne(a)));
      polozky = serazene.map((p) => polozka(p, s(p), `${popisStupnu(stupne(p))} stupeň`, [forma(p), p.nazev].filter(Boolean).join(" · ")));
      for (const x of chybejici) polozky.push({ nadpis: `${STUPNE[x - 1]} stupeň`, pod: "není sjednána", index: null, vyjimka: null });
      // Řádky se řadí od nejtěžšího stupně, ať už sjednané jsou, nebo ne.
      const tize = (r: Polozka) => (r.index === null ? STUPNE.indexOf(r.nadpis.split(" ")[0]) + 1 : Math.max(...stupne(o.pojisteni[r.index])));
      polozky.sort((a, b) => tize(b) - tize(a));
      const stejneStupne = ps.every((p) => stupne(p).join() === stupne(ps[0]).join());
      souhrn = stejneStupne && !chybejici.length ? soucet(ps) : { text: "podle stupně" };
    } else if (k === "smrt" || k === "zavazna_onemocneni") {
      polozky = ps.map((p) => polozka(p, s(p), forma(p) || p.nazev, forma(p) ? p.nazev : ""));
      souhrn = soucet(ps);
    } else {
      polozky = ps.map((p) => {
        const v = k === "trvale_nasledky" ? varianta(p.nazev) : "";
        return polozka(p, s(p), v || p.nazev, v ? p.nazev : forma(p));
      });
      souhrn = { text: pocetVariant(ps.length) };
    }
    skupiny.push({ nadpis: NAZVY[k], pod: "", souhrn, polozky, jedina: false });
  }

  const nehodnocene = (podle.get("jine") ?? []).map((p) => polozka(p, s(p), p.nazev, ""));
  return { skupiny, nehodnocene };
}
