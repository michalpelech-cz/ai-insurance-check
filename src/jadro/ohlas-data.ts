/** Témata dalších kontrol, o která může uživatel projevit zájem. Sdílí je prohlížeč i server. */
export const TEMATA = {
  domacnost: "Domácnost a nemovitost",
  auto: "Auto – povinné ručení a havarijní",
  vypis: "Výpis z účtu – kolik platím za pojištění",
  penze: "Penzijní spoření",
} as const;
export type Tema = keyof typeof TEMATA;

/** Co mohlo chybět, když kontrola nepomohla. Jen výběr z možností, žádný volný text. */
export const CHYBELO = {
  nejasne: "Výsledku nerozumím",
  cteni: "Smlouva se přečetla špatně",
  postup: "Nevím, co dál",
  jine: "Něco jiného",
} as const;
export type Chybelo = keyof typeof CHYBELO;

export const jeEmail = (s: string) => s.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
