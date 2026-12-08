/**
 * Hlášení o tom, že anonymizace nezachytila osobní údaj. Ukládá se jen typ
 * údaje, jeho tvar (zástupné znaky) a popisek, u kterého stál; údaj sám nikdy.
 * Zdroje: uživatel údaj ručně skryl, uživatel nahlásil problém, nebo si ho
 * všiml model při čtení smlouvy.
 */
import { bezpecnyPopisek, HlaseniSchema, PROBLEMY, type Problem, TYPY_UDAJU, type TypUdaje } from "../src/jadro/uniky";
import { uloz } from "./sklad";

/** Nepovinná adresa (např. příchozí webhook Slacku), kam se o každém hlášení pošle krátká zpráva. */
const WEBHOOK = process.env.UNIKY_WEBHOOK;

interface Zaznam {
  zdroj: "skryti" | "hlaseni" | "ai";
  /** Typ uniklého údaje; u hlášení jiného problému null. */
  typ: TypUdaje | null;
  /** Jen u hlášení jiného problému: zvolená možnost. */
  problem: Problem | null;
  tvar: string | null;
  popisek: string | null;
  radek: string | null;
  vyskytu: number | null;
  pojistovna: string | null;
  produkt: string | null;
}

const ZDROJE = { skryti: "uživatel údaj ručně skryl", hlaseni: "uživatel nahlásil problém", ai: "všimla si AI" };

async function zapis(zaznamy: Zaznam[]) {
  if (!zaznamy.length) return;
  const den = new Date().toISOString().slice(0, 10);
  await uloz(
    "unik",
    zaznamy.map((z) => ({ den, ...z })),
  );
  if (!WEBHOOK) return;
  const text = zaznamy
    .map(
      (z) =>
        `Anonymizace: ${ZDROJE[z.zdroj]} – ${z.problem ? PROBLEMY[z.problem][0] : TYPY_UDAJU[z.typ!]}` +
        [z.pojistovna, z.popisek && `u „${z.popisek}“`, z.tvar && `tvar ${z.tvar}`]
          .filter(Boolean)
          .map((x) => `, ${x}`)
          .join(""),
    )
    .join("\n");
  // Upozornění nesmí nic zdržet ani shodit.
  fetch(WEBHOOK, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) }).catch(() => {});
}

/** Hlášení z prohlížeče (krok 2). Vrátí false, když požadavek nedává smysl. */
export async function ulozHlaseni(telo: unknown): Promise<boolean> {
  const h = HlaseniSchema.safeParse(telo);
  if (!h.success) return false;
  const d = h.data;
  if (d.zdroj === "hlaseni") {
    await zapis([
      { zdroj: "hlaseni", typ: null, problem: d.problem, tvar: null, popisek: null, radek: null, vyskytu: null, pojistovna: d.pojistovna, produkt: null },
    ]);
    return true;
  }
  await zapis([
    {
      ...d,
      problem: null,
      // Pojistka: i kdyby prohlížeč poslal něco jiného než tvar, uloží se jen zástupné znaky.
      tvar:
        d.tvar === null
          ? null
          : d.tvar
              .replace(/\p{Lu}/gu, "A")
              .replace(/\p{Ll}/gu, "a")
              .replace(/\d/g, "9"),
      popisek: bezpecnyPopisek(d.popisek),
      produkt: null,
    },
  ]);
  return true;
}

/** Co si při čtení smlouvy všiml model. Vrací typy údajů pro hlášku uživateli. */
export async function ulozNalezyModelu(
  udaje: { typ: TypUdaje; popisek: string | null }[],
  pojistovna: string | null,
  produkt: string | null,
): Promise<TypUdaje[]> {
  const videne = new Set<string>();
  const zaznamy: Zaznam[] = [];
  for (const u of udaje.slice(0, 20)) {
    const popisek = bezpecnyPopisek(u.popisek);
    const klic = `${u.typ}|${popisek}`;
    if (videne.has(klic)) continue;
    videne.add(klic);
    zaznamy.push({
      zdroj: "ai",
      typ: u.typ,
      problem: null,
      tvar: null,
      popisek,
      radek: null,
      vyskytu: null,
      pojistovna: pojistovna?.slice(0, 40) ?? null,
      produkt: produkt?.slice(0, 60) ?? null,
    });
  }
  await zapis(zaznamy);
  return [...new Set(udaje.slice(0, 20).map((u) => u.typ))];
}
