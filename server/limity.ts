/**
 * Ochrana proti zneužití: limit požadavků na jednu adresu a denní strop volání
 * modelu za celý server. Adresy se drží jen v paměti po dobu okna, nikam se
 * nezapisují a po restartu zmizí.
 */
import type { IncomingMessage } from "node:http";

const HODINA = 3_600_000;
const DEN = 24 * HODINA;

type Druh = "extract" | "podminky" | "drobne";
/** Kolik požadavků smí jedna adresa poslat za hodinu a za den. */
const LIMITY: Record<Druh, [hodina: number, den: number]> = {
  extract: [Number(process.env.LIMIT_SMLUV_HODINA ?? 3), Number(process.env.LIMIT_SMLUV_DEN ?? 10)],
  podminky: [3, 6],
  drobne: [60, 300],
};
/** Nejvýš tolik volání modelu denně za všechny uživatele dohromady. */
const DENNI_STROP = Number(process.env.DENNI_STROP ?? 300);
/** Za reverzní proxy (hosting, Cloudflare) je skutečná adresa v hlavičce; bez proxy se jí nesmí věřit. */
const ZA_PROXY = process.env.ZA_PROXY === "1";

const casy = new Map<string, number[]>();
let volaniModelu: number[] = [];

function adresa(req: IncomingMessage): string {
  const hlavicka = req.headers["x-forwarded-for"];
  const prvni = (Array.isArray(hlavicka) ? hlavicka[0] : hlavicka)?.split(",")[0].trim();
  return (ZA_PROXY && prvni) || req.socket.remoteAddress || "?";
}

export type Verdikt = { ok: true } | { ok: false; kod: 429 | 503; chyba: string };

/** Započítá požadavek; když je přes limit, vrátí důvod a nezapočítá ho. */
export function povol(req: IncomingMessage, druh: Druh, ted = Date.now()): Verdikt {
  const klic = `${druh}|${adresa(req)}`;
  const moje = (casy.get(klic) ?? []).filter((t) => ted - t < DEN);
  const [zaHodinu, zaDen] = LIMITY[druh];
  if (moje.filter((t) => ted - t < HODINA).length >= zaHodinu || moje.length >= zaDen) {
    casy.set(klic, moje);
    return { ok: false, kod: 429, chyba: "Příliš mnoho požadavků z vaší adresy. Zkuste to prosím později." };
  }
  if (druh !== "drobne") {
    volaniModelu = volaniModelu.filter((t) => ted - t < DEN);
    if (volaniModelu.length >= DENNI_STROP) {
      return { ok: false, kod: 503, chyba: "Dnešní kapacita služby je vyčerpaná. Zkuste to prosím zítra." };
    }
    volaniModelu.push(ted);
  }
  moje.push(ted);
  casy.set(klic, moje);
  return { ok: true };
}

// Úklid, aby paměť nerostla s počtem adres.
setInterval(() => {
  const ted = Date.now();
  for (const [klic, seznam] of casy) {
    const zive = seznam.filter((t) => ted - t < DEN);
    if (zive.length) casy.set(klic, zive);
    else casy.delete(klic);
  }
}, HODINA).unref();
