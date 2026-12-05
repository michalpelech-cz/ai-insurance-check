/**
 * Odstranění osobních údajů z textu smlouvy. Běží jen v prohlížeči;
 * výstup je jediná věc, která se smí odeslat dál.
 */

export interface RedactionResult {
  text: string;
  /** Kolik údajů kterého druhu bylo odstraněno (pro zobrazení uživateli). */
  odstraneno: Record<string, number>;
}

const RC = /\b(\d{2})(\d{2})(\d{2})\s?\/\s?(\d{3,4})\b/;
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const TELEFON = /(\+|00)\d{3}[\s\d]{9,13}\b|\b\d{3} \d{3} \d{3}\b/g;
const DLOUHE_CISLO = /\b[A-Z]{0,3}\d{8,}\b/g;
const UCET = /\b(\d{1,6}-)?\d{2,10}\/\d{4}\b/g;

/** Řádky s těmito popisky se zahodí celé. */
const CITLIVE_POPISKY = [
  /adres/i,
  /bydli[šs]t/i,
  /trval[ée]ho pobytu/i,
  /telefon/i,
  /e-?mail/i,
  /doklad/i,
  /m[íi]sto narozen/i,
  /st[áa]t narozen/i,
  /datum narozen/i,
  /platnost do/i,
  /\bI[ČC]O?\b/,
  /\bDI[ČC]\b/,
  /z[íi]skatelsk/i,
  /osobn[íi] [čc][íi]slo/i,
  /[čc][íi]slo [úu][čc]tu/i,
  /variabiln/i,
  /[čc][íi]slo pojistn[ée] smlouvy/i,
  /[čc][íi]slo obchodn[íi]ho p[řr][íi]padu/i,
  /elektronicky podepsal/i,
  /pod[íi]l v %/i,
];

const POPISEK_JMENA = /(jm[ée]no|p[řr][íi]jmen[íi]|obchodn[íi] firma)[^:]*:?/i;

/** Od prvního z těchto nadpisů dál už ve smlouvě nejsou údaje o pojištění. */
const KONEC_OBSAHU = [
  /^\s*obmy[šs]len[ée] osoby/i,
  /^\s*prohl[áa][šs]en[íi] pojistn[íi]ka/i,
  /^\s*podpisy\b/i,
];

export function vekZRodnehoCisla(
  rr: number,
  mm: number,
  dd: number,
  delkaKoncovky: number,
  dnes: Date,
): { vek: number; pohlavi: "muž" | "žena" } | null {
  const pohlavi = mm > 50 ? "žena" : "muž";
  let mesic = mm > 50 ? mm - 50 : mm;
  if (mesic > 20) mesic -= 20;
  if (mesic < 1 || mesic > 12 || dd < 1 || dd > 31) return null;
  const aktualniRR = dnes.getFullYear() % 100;
  const rok = delkaKoncovky === 3 ? 1900 + rr : rr <= aktualniRR ? 2000 + rr : 1900 + rr;
  let vek = dnes.getFullYear() - rok;
  const predNarozeninami =
    dnes.getMonth() + 1 < mesic || (dnes.getMonth() + 1 === mesic && dnes.getDate() < dd);
  if (predNarozeninami) vek -= 1;
  if (vek < 0 || vek > 110) return null;
  return { vek, pohlavi };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function redact(vstup: string, dnes: Date = new Date()): RedactionResult {
  const odstraneno: Record<string, number> = {};
  const pricti = (druh: string, n = 1) => {
    if (n > 0) odstraneno[druh] = (odstraneno[druh] ?? 0) + n;
  };

  let radky = vstup.split(/\r?\n/);

  // 1) Odříznout prohlášení, obmyšlené osoby a podpisy.
  const konec = radky.findIndex(
    (r, i) => i > radky.length * 0.2 && KONEC_OBSAHU.some((re) => re.test(r)),
  );
  if (konec > 0) {
    pricti("řádky s prohlášeními a podpisy", radky.length - konec);
    radky = radky.slice(0, konec);
  }

  // 2) Posbírat jména z řádků s popiskem jména.
  const jmena = new Set<string>();
  for (const r of radky) {
    const m = r.match(POPISEK_JMENA);
    if (!m) continue;
    const hodnota = r.slice((m.index ?? 0) + m[0].length);
    for (const slovo of hodnota.split(/[\s,]+/)) {
      const cisty = slovo.replace(/[^\p{L}-]/gu, "");
      if (cisty.length >= 3 && /^\p{Lu}/u.test(cisty) && !/^(a\.s|s\.r\.o)/i.test(cisty)) {
        jmena.add(cisty);
      }
    }
  }
  const jmenaRe = jmena.size
    ? new RegExp(
        `(?<![\\p{L}])(${[...jmena].map(escapeRegExp).join("|")})(?![\\p{L}])`,
        "giu",
      )
    : null;

  // 3) Projít řádky.
  const vystup: string[] = [];
  for (let r of radky) {
    const rc = r.match(RC);
    const info = rc && vekZRodnehoCisla(+rc[1], +rc[2], +rc[3], rc[4].length, dnes);
    if (info) {
      pricti("rodná čísla");
      if (/rodn/i.test(r)) vystup.push(`[Osoba: ${info.pohlavi}, věk ${info.vek} let]`);
      continue;
    }
    if (POPISEK_JMENA.test(r)) {
      pricti("jména");
      continue;
    }
    if (CITLIVE_POPISKY.some((re) => re.test(r))) {
      pricti("řádky s kontaktními a identifikačními údaji");
      continue;
    }
    const nahrad = (re: RegExp, druh: string, cim: string) => {
      const n = r.match(re)?.length ?? 0;
      if (n) {
        pricti(druh, n);
        r = r.replace(re, cim);
      }
    };
    nahrad(EMAIL, "e-maily", "[E-MAIL]");
    nahrad(TELEFON, "telefony", "[TELEFON]");
    nahrad(UCET, "čísla účtů", "[ÚČET]");
    nahrad(DLOUHE_CISLO, "čísla smluv a dokladů", "[ČÍSLO]");
    if (jmenaRe) nahrad(jmenaRe, "jména", "[JMÉNO]");
    vystup.push(r);
  }

  const text = vystup
    .join("\n")
    .replace(/[ \t]{3,}/g, "  ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text, odstraneno };
}
