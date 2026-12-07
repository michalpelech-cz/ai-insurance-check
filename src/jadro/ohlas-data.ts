/** Témata dalších kontrol, o která může uživatel projevit zájem. Sdílí je prohlížeč i server. */
export const TEMATA = {
  domacnost: "Pojištění domácnosti",
  nemovitost: "Pojištění nemovitosti",
  auto: "Povinné ručení a havarijní",
  cestovni: "Cestovní pojištění",
  vypis: "Výpis z účtu – kolik platím za pojištění",
  penze: "Penzijní spoření",
} as const;
export type Tema = keyof typeof TEMATA;

export const jeEmail = (s: string) => s.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
