/**
 * Ochrana proti zneužití: limit požadavků na jednu adresu a denní strop volání
 * modelu za celý server. Adresy se drží jen v paměti po dobu okna, nikam se
 * nezapisují a po restartu zmizí.
 */
import type { IncomingMessage } from "node:http";
import { oznam } from "./slack";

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
/**
 * Počet důvěryhodných proxy před serverem (1 = jen hosting, 2 = Cloudflare a hosting).
 * Každá proxy připíše na konec hlavičky X-Forwarded-For adresu, od které požadavek dostala;
 * začátek hlavičky si může vymyslet odesílatel, proto se adresa bere od konce.
 */
const ZA_PROXY = Math.max(0, Math.floor(Number(process.env.ZA_PROXY ?? 0)) || 0);

/**
 * Hlavička, do které hosting zapisuje adresu návštěvníka (na Railway `x-real-ip`). Má přednost před
 * X-Forwarded-For: za Cloudflare a Railway v X-Forwarded-For adresa návštěvníka vůbec není.
 * Nastavovat jen tehdy, když hlavičku přepisuje sám hosting, jinak by si ji mohl odesílatel vymyslet.
 */
const HLAVICKA_ADRESY = (process.env.HLAVICKA_ADRESY ?? "").trim().toLowerCase();

const casy = new Map<string, number[]>();
let volaniModelu: number[] = [];

function adresa(req: IncomingMessage): string {
  if (HLAVICKA_ADRESY) {
    const h = req.headers[HLAVICKA_ADRESY];
    const hodnota = (Array.isArray(h) ? h[0] : h)?.trim();
    if (hodnota) return hodnota;
  }
  const hlavicka = req.headers["x-forwarded-for"];
  const retez = (Array.isArray(hlavicka) ? hlavicka.join(",") : (hlavicka ?? ""))
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  return (ZA_PROXY > 0 && retez[retez.length - ZA_PROXY]) || req.socket.remoteAddress || "?";
}

export type Verdikt = { ok: true } | { ok: false; kod: 429 | 503; chyba: string };

/** Započítá požadavek; když je přes limit, vrátí důvod a nezapočítá ho. */
export function povol(req: IncomingMessage, druh: Druh, ted = Date.now()): Verdikt {
  const klic = `${druh}|${adresa(req)}`;
  const moje = (casy.get(klic) ?? []).filter((t) => ted - t < DEN);
  const [zaHodinu, zaDen] = LIMITY[druh];
  if (moje.filter((t) => ted - t < HODINA).length >= zaHodinu || moje.length >= zaDen) {
    casy.set(klic, moje);
    if (druh !== "drobne") oznam("Finkontrolka: někdo narazil na limit kontrol z jedné adresy.", "limit-adresa");
    return { ok: false, kod: 429, chyba: "Dosáhli jste limitu kontrol z jedné adresy. Zkuste to prosím později." };
  }
  if (druh !== "drobne") {
    volaniModelu = volaniModelu.filter((t) => ted - t < DEN);
    if (volaniModelu.length >= DENNI_STROP) {
      oznam(`Finkontrolka: denní strop ${DENNI_STROP} volání modelu je vyčerpaný, další kontroly se odmítají.`, "strop-100", 6 * HODINA);
      return { ok: false, kod: 503, chyba: "Dnešní kapacita služby je vyčerpaná. Zkuste to prosím zítra." };
    }
    volaniModelu.push(ted);
    if (volaniModelu.length === Math.ceil(DENNI_STROP * 0.8)) {
      oznam(
        `Finkontrolka: využito 80 % denního stropu volání modelu (${volaniModelu.length} z ${DENNI_STROP} za posledních 24 hodin).`,
        "strop-80",
        6 * HODINA,
      );
    }
  }
  moje.push(ted);
  casy.set(klic, moje);
  return { ok: true };
}

/**
 * Řekne, jestli adresa smí právě teď poslat další smlouvu ke čtení, a když ne, za kolik minut to půjde.
 * Nic nezapočítává; stránka se tím ptá předem, aby člověk nepřipravoval smlouvu zbytečně.
 */
export function volnoProSmlouvu(req: IncomingMessage, ted = Date.now()): { volno: boolean; zaMinut: number } {
  const moje = (casy.get(`extract|${adresa(req)}`) ?? []).filter((t) => ted - t < DEN).sort((a, b) => a - b);
  const zaHodinu = moje.filter((t) => ted - t < HODINA);
  const [limitHodina, limitDen] = LIMITY.extract;
  // Limit se uvolní, až z okna vypadne tolik nejstarších požadavků, aby jich zbylo pod limit.
  const uvolni = (seznam: number[], limit: number, okno: number) => (seznam.length >= limit ? seznam[seznam.length - limit] + okno : ted);
  const kdy = Math.max(uvolni(zaHodinu, limitHodina, HODINA), uvolni(moje, limitDen, DEN));
  return { volno: kdy <= ted, zaMinut: Math.max(0, Math.ceil((kdy - ted) / 60_000)) };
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
