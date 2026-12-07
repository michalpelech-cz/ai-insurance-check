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
const DATUM = /\b(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})\b/;
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const TELEFON = /(\+|00)\d{3}[\s\d]{9,13}\b|\b\d{3} \d{3} \d{3}\b/g;
const DLOUHE_CISLO = /\b[A-Z]{0,3}\d{8,}\b/g;
const UCET = /\b(\d{1,6}-)?\d{2,10}\/\d{4}\b/g;

/** Řádky s těmito popisky se zahodí celé. */
const CITLIVE_POPISKY = [
  /adres/i,
  /bydli[šs]t/i,
  /trval[ée]ho pobytu/i,
  /^\s*(ulice|m[ěe]sto|obec|ps[čc]|zem[ěe])(?![\p{L}])/iu,
  /telefon/i,
  /e-?mail/i,
  /doklad/i,
  /m[íi]sto narozen/i,
  /st[áa]t narozen/i,
  /datum narozen/i,
  /platnost do/i,
  /^\s*platnost\s+\d/i,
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

/** Popisek, za kterým následuje jméno osoby nebo firmy. */
const POPISEK_JMENA = /jm[ée]no|p[řr][íi]jmen[íi]|obchodn[íi] firma/i;
/** Řádek typu "1. pojištěná osoba   Jan Novák": jméno se nahradí, řádek zůstane. */
const POPISEK_OSOBY = /^\s*\d+\.\s*poji[šs]t[ěe]n[áaýy] osoba/i;
/**
 * Řádek typu "Pojistník: Jan Novák, nar. …" nebo "Pojištěný č. 1: Jan Novák".
 * Jméno za dvojtečkou se nahradí značkou všude v dokumentu, řádek zůstane.
 */
const ROLE_OSOBY =
  /^\s*(?:pojistn[íi]k|poji[šs]t[ěe]n[áaýy](?: osoba)?|opr[áa]vn[ěe]n[áa] osoba|obmy[šs]len[áaýy](?: osoba)?|z[áa]konn[ýy] z[áa]stupce|pl[áa]tce)(?:\s*(?:[čc]\.)?\s*\d+)?\s*:\s*(.+)$/iu;
const DATUM_NAROZENI = /datum narozen[íi]/i;
/** Samotný rok narození se nahradí věkem, aby ho model nepočítal k datu dokumentu. */
const ROK_NAROZENI = /rok narozen[íi]:?\s*((?:19|20)\d{2})\b/gi;

/** Od prvního z těchto nadpisů dál už ve smlouvě nejsou údaje o pojištění. */
const KONEC_OBSAHU = [
  /^\s*(?:\d+\.\s*)?(opr[áa]vn[ěe]n[ée]\s*\/\s*)?obmy[šs]len[ée] osoby/i,
  /^\s*(?:\d+\.\s*)?prohl[áa][šs]en[íi] pojistn[íi]ka/i,
  /^\s*(?:\d+\.\s*)?podpisy\b/i,
];

const FIREMNI_PRIPONA = /^(a\.?s\.?|s\.?r\.?o\.?|spol\.?|k\.?s\.?|v\.?o\.?s\.?|z\.?s\.?)$/i;

export function vekZData(den: number, mesic: number, rok: number, dnes: Date): number | null {
  if (mesic < 1 || mesic > 12 || den < 1 || den > 31) return null;
  let vek = dnes.getFullYear() - rok;
  const predNarozeninami =
    dnes.getMonth() + 1 < mesic || (dnes.getMonth() + 1 === mesic && dnes.getDate() < den);
  if (predNarozeninami) vek -= 1;
  return vek < 0 || vek > 110 ? null : vek;
}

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
  const aktualniRR = dnes.getFullYear() % 100;
  const rok = delkaKoncovky === 3 ? 1900 + rr : rr <= aktualniRR ? 2000 + rr : 1900 + rr;
  const vek = vekZData(dd, mesic, rok, dnes);
  return vek === null ? null : { vek, pohlavi };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Vrátí hodnotu z řádku "popisek: hodnota" nebo "popisek    hodnota",
 * pokud vypadá jako jméno (slova s velkým počátečním písmenem). Řádky se
 * třemi a více sloupci jsou hlavičky tabulek a jméno v nich nehledáme.
 */
function jmenoZRadku(radek: string): string | null {
  const sloupce = radek
    .split(/:\s+|:$|\s{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sloupce.length !== 2) return null;
  const slova = sloupce[1].split(/[\s,]+/).filter(Boolean);
  if (!slova.length || slova.length > 6) return null;
  const jeJmeno = slova.every(
    (s) => FIREMNI_PRIPONA.test(s) || /^\p{Lu}[\p{L}.'-]*$/u.test(s),
  );
  return jeJmeno ? sloupce[1] : null;
}

/** Jméno za popiskem role: dvě až čtyři slova s velkým písmenem před čárkou nebo mezerou ve sloupcích. */
function jmenoZaRoli(radek: string): string | null {
  const m = radek.match(ROLE_OSOBY);
  if (!m) return null;
  const kandidat = m[1].split(/,|\s{2,}|\(/)[0].trim();
  const slova = kandidat.split(/\s+/).filter(Boolean);
  const tituly = /^(ing|mgr|bc|mudr|judr|rndr|phdr|paeddr|mvdr|doc|prof|ph\.?d|csc|mba|dis)\.?$/i;
  const jmena = slova.filter((x) => !tituly.test(x));
  if (jmena.length < 2 || jmena.length > 4) return null;
  return jmena.every((x) => /^\p{Lu}[\p{L}'-]+$/u.test(x)) ? jmena.join(" ") : null;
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

  // 2) Posbírat jména. Každé celé jméno dostane vlastní značku, aby šlo
  //    v tabulkách rozlišit osoby i bez jmen.
  const celaJmena: string[] = [];
  const casti = new Set<string>();
  for (const r of radky) {
    const zaRoli = jmenoZaRoli(r);
    if (!zaRoli && !POPISEK_JMENA.test(r) && !POPISEK_OSOBY.test(r)) continue;
    const jmeno = zaRoli ?? jmenoZRadku(r);
    if (!jmeno) continue;
    if (!celaJmena.includes(jmeno)) celaJmena.push(jmeno);
    for (const slovo of jmeno.split(/[\s,]+/)) {
      const ciste = slovo.replace(/[^\p{L}-]/gu, "");
      if (ciste.length >= 3 && !FIREMNI_PRIPONA.test(slovo)) casti.add(ciste);
    }
  }
  const hranice = (vzor: string) => new RegExp(`(?<![\\p{L}])(${vzor})(?![\\p{L}])`, "giu");
  // Příjmení se v textu objevují i skloňovaná ("pro Novákovou", "s Novákem").
  const sTvary = (cast: string) =>
    /ová$/.test(cast)
      ? `${escapeRegExp(cast.slice(0, -1))}(?:á|é|ou)`
      : cast.length >= 5
        ? `${escapeRegExp(cast)}(?:ovi|em|ou|a|u|e)?`
        : escapeRegExp(cast);
  const castiRe = casti.size ? hranice([...casti].map(sTvary).join("|")) : null;
  const maRodnaCisla = radky.some((r) => {
    const m = r.match(RC);
    return !!m && vekZRodnehoCisla(+m[1], +m[2], +m[3], m[4].length, dnes) !== null;
  });

  // Data narození známá z rodných čísel a z řádků "datum narození" se
  // odstraní všude, kde se v dokumentu opakují (obmyšlené osoby, podpisy).
  const dataNarozeni = new Set<string>();
  for (const r of radky) {
    const m = r.match(RC);
    if (m && vekZRodnehoCisla(+m[1], +m[2], +m[3], m[4].length, dnes)) {
      const mesic = (+m[2] > 50 ? +m[2] - 50 : +m[2]) % 20;
      const aktualniRR = dnes.getFullYear() % 100;
      const rok = m[4].length === 3 || +m[1] > aktualniRR ? 1900 + +m[1] : 2000 + +m[1];
      dataNarozeni.add(`${+m[3]}\\.\\s?0?${mesic}\\.\\s?${rok}`);
    }
    const d = DATUM_NAROZENI.test(r) && r.match(DATUM);
    if (d) dataNarozeni.add(`0?${+d[1]}\\.\\s?0?${+d[2]}\\.\\s?${d[3]}`);
  }
  const dataNarozeniRe = dataNarozeni.size
    ? new RegExp(`\\(?\\s*(?<!\\d)0?(${[...dataNarozeni].join("|")})(?!\\d)\\s*\\)?`, "g")
    : null;
  /** Datum hned za jménem osoby, typicky "Jan Novák (1. 2. 1980)". */
  const DATUM_U_OSOBY = /(\[(?:OSOBA \d+|JMÉNO)\]),?\s*\(?\s*\d{1,2}\.\s?\d{1,2}\.\s?\d{4}\s*\)?/g;

  // 3) Projít řádky.
  const vystup: string[] = [];
  for (let r of radky) {
    const nahrad = (re: RegExp, druh: string, cim: string) => {
      const n = r.match(re)?.length ?? 0;
      if (n) {
        pricti(druh, n);
        r = r.replace(re, cim);
      }
    };
    const nahradJmena = () => {
      celaJmena.forEach((jmeno, i) =>
        nahrad(hranice(escapeRegExp(jmeno).replace(/\s+/g, "\\s+")), "jména", `[OSOBA ${i + 1}]`),
      );
      if (castiRe) nahrad(castiRe, "jména", "[JMÉNO]");
    };

    const rc = r.match(RC);
    const info = rc && vekZRodnehoCisla(+rc[1], +rc[2], +rc[3], rc[4].length, dnes);
    if (info) {
      pricti("rodná čísla");
      if (/rodn|r\.\s?[čc]\./i.test(r)) vystup.push(`[Osoba: ${info.pohlavi}, věk ${info.vek} let]`);
      continue;
    }
    if (DATUM_NAROZENI.test(r)) {
      // Bez rodných čísel je datum narození jediný zdroj věku.
      const d = r.match(DATUM);
      const vek = d && vekZData(+d[1], +d[2], +d[3], dnes);
      pricti("data narození");
      if (!maRodnaCisla && vek !== null && vek !== undefined) {
        // Popisek říká, čí věk to je. Datum ani jiná čísla v něm zůstat nesmí.
        const popisek = r
          .replace(new RegExp(DATUM.source, "g"), "")
          .replace(DATUM_NAROZENI, "")
          .replace(/\d{3,}/g, "")
          .replace(/[:\s]+/g, " ")
          .trim()
          .slice(0, 40);
        vystup.push(`[Osoba${popisek ? ` (${popisek})` : ""}: věk ${vek} let]`);
      }
      continue;
    }
    if (POPISEK_OSOBY.test(r)) {
      nahradJmena();
      vystup.push(r);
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
    if (r.match(ROK_NAROZENI)) {
      pricti("data narození");
      r = r.replace(ROK_NAROZENI, (_, rok) => `věk ${dnes.getFullYear() - Number(rok)} let`);
    }
    nahrad(EMAIL, "e-maily", "[E-MAIL]");
    nahrad(TELEFON, "telefony", "[TELEFON]");
    nahrad(UCET, "čísla účtů", "[ÚČET]");
    nahrad(DLOUHE_CISLO, "čísla smluv a dokladů", "[ČÍSLO]");
    nahradJmena();
    if (dataNarozeniRe) nahrad(dataNarozeniRe, "data narození", "");
    if (r.match(DATUM_U_OSOBY)) {
      pricti("data narození", r.match(DATUM_U_OSOBY)!.length);
      r = r.replace(DATUM_U_OSOBY, "$1");
    }
    vystup.push(r);
  }

  const text = vystup
    .join("\n")
    .replace(/[ \t]{3,}/g, "  ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text, odstraneno };
}
