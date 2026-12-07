import { kc } from "../jadro/dom";
import type { Finding } from "./evaluate";

/** Texty společné pro výsledek na obrazovce a pro PDF report. */
export const POPISKY = { ok: "V pořádku", hrana: "Na hraně", nedostatecne: "Pod minimem", info: "Informace" } as const;
export const V_CENE = "bez příplatku, součást navýšení jiného stupně";

export const textZmeny = (x: number | null) =>
  x === null ? "cenu určí pojišťovna" : x === 0 ? V_CENE : `${x > 0 ? "+" : "−"}${kc(Math.abs(x))} měsíčně`;

export const tvarZmen = (n: number) => (n === 1 ? "změna krytí" : n >= 2 && n <= 4 ? "změny krytí" : "změn krytí");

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

export const UPOZORNENI =
  "Orientační hodnocení, ne finanční poradenství ani doporučení ke konkrétní smlouvě. Vychází jen z údajů ve smlouvě a z vašich odpovědí a nezná váš zdravotní stav, další smlouvy ani přesné znění pojistných podmínek. Uvedené ceny jsou odhad. Než smlouvu změníte nebo zrušíte, poraďte se s odborníkem a starou smlouvu nerušte, dokud není nová přijatá.";
