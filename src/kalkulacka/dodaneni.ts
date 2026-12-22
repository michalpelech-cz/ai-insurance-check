/**
 * Orientační výpočet dodanění při zrušení životního pojištění podle specifikace
 * docs/specifikace-kalkulacka-dodaneni-2026-12-22.md. Čistá funkce bez přístupu ke stránce;
 * počítá se jen v prohlížeči a zadané hodnoty se nikam neposílají.
 */

export type Uzavreni = "do2023" | "od2024";
export type Situace = "vypoved" | "prevod" | "invalidita3" | "smrt";
export type Priznani = "vzdy" | "nad-limit" | "samostatne-ne";

export interface Vstup {
  uzavreni: Uzavreni;
  /** Doba trvání smlouvy v celých kalendářních měsících. */
  mesice: number;
  /** Věk pojistníka v roce zrušení. */
  vek: number;
  situace: Situace;
  /** Vlastní odpočty za bezprostředně předcházejících 10 zdaňovacích období. */
  odpocty: number;
  /** Osvobozené příspěvky zaměstnavatele za běžný rok a 10 předcházejících let. */
  prispevky: number;
  /** Orientační sazba daně. */
  sazba: 0.15 | 0.23;
}

export type Duvod = "vyjimka" | "podminky-splneny" | "neni-co-dodanit" | "dodanuje";

export interface Vysledek {
  dodanuje: boolean;
  duvod: Duvod;
  /** Požadovaná doba trvání v měsících podle data uzavření. */
  limit: number;
  /** Příjem podle § 10 (vlastní odpočty). */
  p10: number;
  /** Příjem podle § 6 (příspěvky zaměstnavatele). */
  p6: number;
  dan: number;
  priznani: Priznani | null;
}

/** Od této částky příjmů podle § 7 až § 10 podává zaměstnanec přiznání (§ 38g odst. 2). */
export const LIMIT_PRIZNANI = 20_000;
export const LIMIT_ODPOCTU_ROCNE = 48_000;
export const LIMIT_PRISPEVKU_ROCNE = 50_000;

export const limitMesicu = (uzavreni: Uzavreni) => (uzavreni === "do2023" ? 60 : 120);

export function spocitej(v: Vstup): Vysledek {
  const limit = limitMesicu(v.uzavreni);
  const nic = { limit, p10: 0, p6: 0, dan: 0, priznani: null };
  if (v.situace !== "vypoved") return { dodanuje: false, duvod: "vyjimka", ...nic };
  if (v.vek >= 60 && v.mesice >= limit) return { dodanuje: false, duvod: "podminky-splneny", ...nic };
  const p10 = Math.max(0, v.odpocty);
  const p6 = Math.max(0, v.prispevky);
  if (p10 + p6 === 0) return { dodanuje: false, duvod: "neni-co-dodanit", ...nic };
  return {
    dodanuje: true,
    duvod: "dodanuje",
    limit,
    p10,
    p6,
    dan: Math.round((p10 + p6) * v.sazba),
    priznani: p6 > 0 ? "vzdy" : p10 > LIMIT_PRIZNANI ? "nad-limit" : "samostatne-ne",
  };
}

/** Celé kalendářní měsíce mezi vznikem a zrušením smlouvy (data ve tvaru RRRR-MM-DD). */
export function mesiceMezi(vznik: string, zruseni: string): number | null {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(vznik);
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(zruseni);
  if (!a || !b) return null;
  const mesice = (Number(b[1]) - Number(a[1])) * 12 + (Number(b[2]) - Number(a[2])) - (Number(b[3]) < Number(a[3]) ? 1 : 0);
  return mesice >= 0 ? mesice : null;
}

/** Částka ve tvaru „1 234 Kč“ s pevnými mezerami. */
export const koruny = (castka: number) => `${String(Math.round(castka)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0Kč`;
