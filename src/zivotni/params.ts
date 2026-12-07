/**
 * Parametry státního systému pro rok 2026. Jednou ročně aktualizovat.
 * Zdroj: ČSSZ – Přehled nejdůležitějších údajů pro sociální zabezpečení v roce 2026.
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
  /** Věk, do kterého se dopočítává doba pojištění a do kterého nahrazujeme příjem. */
  duchodovyVek: 65,
  /** Zjednodušený začátek doby pojištění. */
  zacatekPojisteni: 20,
  /** Pozůstalostní důchody: podíl z procentní výměry zemřelého. */
  vdovskyPodil: 0.5,
  sirotciPodil: 0.4,
  /** Nemocenská OSVČ při minimálním základu 9 000 Kč (Kč/den od 15. dne). */
  nemocenskaOsvcMinimumDen: 180,
  /** Hrubý odhad nemocenské zaměstnance jako podíl čistého příjmu. */
  nemocenskaZamestnanecPodil: 0.6,
  /** Reálný výnos, kterým se přepočítává dlouhodobý výpadek příjmu na jednorázovou částku. */
  realnyVynos: 0.02,
} as const;
