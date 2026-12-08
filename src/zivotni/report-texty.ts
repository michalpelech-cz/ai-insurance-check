import { kc } from "../jadro/dom";
import type { Finding } from "./evaluate";

/** Texty společné pro výsledek na obrazovce a pro PDF report. */
export const POPISKY = { ok: "V pořádku", hrana: "Na hraně", nedostatecne: "Pod minimem", info: "Informace" } as const;
export const V_CENE = "bez příplatku, součást navýšení jiného stupně";

export const textZmeny = (x: number | null) =>
  x === null ? "cenu určí pojišťovna" : x === 0 ? V_CENE : `${x > 0 ? "+" : "−"}${kc(Math.abs(x))} měsíčně`;

/** Nadpis shrnutí podle počtu rizik pod minimem. */
export const nadpisShrnuti = (n: number) =>
  n === 0 ? "Žádné místo pod minimem" : `${n} ${n === 1 ? "místo" : n <= 4 ? "místa" : "míst"} pod minimem`;
export const BEZ_MEZER = "Všechna hodnocená rizika pokrývají aspoň nezbytné minimum.";
export const POZNAMKA_K_CENE = "Cenu případných změn určí pojišťovna.";

/** Popisky k jednomu hodnocenému riziku: jednotka, text u stupnice a věta o tom, kolik chybí. */
export function popisNalezu(n: Finding) {
  const j = n.jednotka === "Kč/den" ? "Kč / den" : n.jednotka;
  const vpravo =
    n.optimum <= 0
      ? "není potřeba"
      : n.minimum > 0
        ? `min. ${kc(n.minimum, j)} · opt. ${kc(n.optimum, j)}`
        : `opt. ${kc(n.optimum, j)}`;
  const doplneni =
    n.stav === "nedostatecne"
      ? ` K minimu chybí ${kc(n.minimum - n.ma, j)}${
          n.cenaDoplneni === 0
            ? ", doplní ho navýšení jiného stupně"
            : n.cenaDoplneni !== null
              ? `, doplnění vyjde zhruba na ${kc(n.cenaDoplneni)} měsíčně`
              : ""
        }.`
      : "";
  return { j, vpravo, doplneni, mate: `Máte ${kc(n.ma, j)}` };
}

export const UPOZORNENI_NADPIS = "Nejde o finanční poradenství ani doporučení";
export const UPOZORNENI =
  "Hodnocení vychází jen z údajů ve smlouvě a z vašich odpovědí a nezná všechny podmínky pojištění. Ukazuje, kde krytí podle našich pravidel nestačí, ne co máte udělat. Než na smlouvě cokoli změníte, proberte to s finančním poradcem nebo pojišťovnou. Stávající smlouvu nerušte dřív, než máte sjednanou novou.";
  "Orientační hodnocení, ne finanční poradenství ani doporučení ke konkrétní smlouvě. Vychází jen z údajů ve smlouvě a z vašich odpovědí a nezná váš zdravotní stav, další smlouvy ani přesné znění pojistných podmínek. Uvedené ceny jsou odhad. Než smlouvu změníte nebo zrušíte, poraďte se s odborníkem a starou smlouvu nerušte, dokud není nová přijatá.";
