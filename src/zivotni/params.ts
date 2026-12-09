/**
 * Parametry státního systému pro rok 2026. Jednou ročně aktualizovat.
 * Zdroje: ČSSZ – Přehled nejdůležitějších údajů pro sociální zabezpečení v roce 2026,
 * zákony 155/1995 Sb., 187/2006 Sb., 586/1992 Sb., 589/1992 Sb. a 592/1992 Sb.; přehled je v zdroje.html.
 */
export const PARAMS = {
  rok: 2026,
  /** Základní výměra důchodu (Kč měsíčně). */
  zakladniVymera: 4900,
  /** Redukční hranice osobního vyměřovacího základu a zápočet v jednotlivých pásmech. */
  redukcniHranice1: 21546,
  redukcniHranice2: 195868,
  zapocetDoHranice1: 0.99,
  zapocetMeziHranicemi: 0.26,
  /** Procentní výměra invalidního důchodu III. stupně za rok pojištění. */
  procentoZaRok: 0.01495,
  /** Věk, do kterého se dopočítává doba pojištění a do kterého nahrazujeme příjem. Zjednodušení: zákon ho mladším ročníkům zvyšuje až na 67 let. */
  duchodovyVek: 65,
  /** Zjednodušený začátek doby pojištění. */
  zacatekPojisteni: 20,
  /** Pozůstalostní důchody: podíl z procentní výměry zemřelého. */
  vdovskyPodil: 0.5,
  sirotciPodil: 0.4,
  /** Nejnižší procentní výměra invalidního důchodu III. stupně; II. stupeň polovina, I. stupeň třetina. */
  minimalniProcentniVymera: 4900,
  /** Nemocenské: redukční hranice denního vyměřovacího základu a zápočet v pásmech. */
  nemocenskeHranice: [1633, 2449, 4897],
  nemocenskeZapocet: [0.9, 0.6, 0.3],
  /** Sazba nemocenského od 15. do 30. dne (od 31. dne 66 %, od 61. dne 72 %). */
  nemocenskeSazba: 0.6,
  /** Nejnižší měsíční základ, ze kterého si OSVČ může platit nemocenské pojištění. */
  nemocenskeOsvcMinimalniZaklad: 9000,
  /** Přepočet čisté mzdy na hrubou: pojistné zaměstnance (7,1 % sociální + 4,5 % zdravotní), daň a základní sleva. */
  pojistneZamestnance: 0.116,
  dan: 0.15,
  danVyssi: 0.23,
  /** Trojnásobek průměrné mzdy (48 967 Kč), od kterého platí vyšší sazba daně. */
  hraniceVyssiDane: 146901,
  slevaNaPoplatnika: 2570,
  /** Orientační pojistná částka pro případ smrti podle Ministerstva financí: násobek ročního příjmu. */
  smrtRocnichPrijmu: 3,
  /** Reálný výnos, kterým se přepočítává dlouhodobý výpadek příjmu na jednorázovou částku. */
  realnyVynos: 0.02,
} as const;
