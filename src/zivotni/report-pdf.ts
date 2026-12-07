/**
 * PDF report výsledku. Sestavuje se celý v prohlížeči z dat, která už v něm
 * jsou; na server se kvůli němu nic neposílá.
 */
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import { kc, mezery } from "../jadro/dom";
import type { Finding, Report } from "./evaluate";
import type { ConditionNote } from "./produkty";
import { popisNalezu, POPISKY, textZmeny, tvarUprav, UPOZORNENI, V_CENE } from "./report-texty";
import type { Contract } from "./schema";
import { souhrn, type Prideleni } from "./souhrn";

export interface DataReportu {
  contract: Contract;
  report: Report;
  /** Rozdělení rozpočtu, pokud ho uživatel ve výsledku zadal. */
  rozpocet: { polozky: Prideleni[]; celkem: number } | null;
  /** Přehled z pojistných podmínek, pokud je k dispozici. */
  podminky: { uvod: string; poznamky: ConditionNote[] } | null;
  dnes: Date;
}
export interface Pisma {
  regular: ArrayBuffer | Uint8Array;
  medium: ArrayBuffer | Uint8Array;
  bold: ArrayBuffer | Uint8Array;
}

const hex = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const B = {
  ink: hex("#0E1512"),
  muted: hex("#5B6560"),
  line: hex("#E3E7E4"),
  accent: hex("#0B7A5A"),
  brand: hex("#0D3B2C"),
  onBrand: hex("#BFD8CB"),
  lime: hex("#C8F06E"),
  tint: hex("#EBF5F0"),
  white: rgb(1, 1, 1),
};
const STAV: Record<Finding["stav"], { barva: RGB; pozadi: RGB }> = {
  ok: { barva: hex("#0B7A5A"), pozadi: hex("#E3F2EC") },
  hrana: { barva: hex("#A86A00"), pozadi: hex("#FBF1DC") },
  nedostatecne: { barva: hex("#C2412D"), pozadi: hex("#FBE6E2") },
  info: { barva: hex("#5B6560"), pozadi: hex("#F1F4F2") },
};

const SIRKA = 595.28;
const VYSKA = 841.89;
const OKRAJ = 44;
const OBSAH = SIRKA - 2 * OKRAJ;
const SPODEK = 60;

interface Styl {
  font: PDFFont;
  size: number;
  color: RGB;
  /** Výška řádku. */
  lh: number;
}

export async function sestavPdf(data: DataReportu, pisma: Pisma): Promise<Uint8Array> {
  const { contract: c, report } = data;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [regular, medium, bold] = await Promise.all(
    [pisma.regular, pisma.medium, pisma.bold].map((p) => doc.embedFont(p, { subset: false })),
  );
  doc.setTitle("Kontrola životního pojištění");
  doc.setAuthor("Finkontrolka");
  doc.setLanguage("cs");
  doc.setCreationDate(data.dnes);

  const S = {
    text: { font: regular, size: 9.5, color: B.ink, lh: 14 },
    maly: { font: regular, size: 8.5, color: B.muted, lh: 12 },
    tlumeny: { font: regular, size: 9.5, color: B.muted, lh: 14 },
    silny: { font: bold, size: 9.5, color: B.ink, lh: 14 },
    h1: { font: bold, size: 19, color: B.ink, lh: 24 },
    h2: { font: bold, size: 13, color: B.ink, lh: 18 },
    h3: { font: bold, size: 10.5, color: B.ink, lh: 15 },
  } satisfies Record<string, Styl>;

  let page!: PDFPage;
  /** Vzdálenost od horního okraje stránky. */
  let y = 0;
  const novaStrana = () => {
    page = doc.addPage([SIRKA, VYSKA]);
    y = OKRAJ;
  };
  /** Zajistí místo pro blok dané výšky; když se nevejde, začne novou stranu. */
  const misto = (h: number) => {
    if (y + h > VYSKA - SPODEK) novaStrana();
  };

  /** Pevné mezery drží slova u sebe při zalamování, do PDF se píšou jako obyčejné. */
  const zalom = (text: string, styl: Styl, sirka: number): string[] => {
    const radky: string[] = [];
    for (const odstavec of mezery(text).split("\n")) {
      let radek = "";
      for (const slovo of odstavec.split(" ")) {
        const zkus = radek ? `${radek} ${slovo}` : slovo;
        if (radek && styl.font.widthOfTextAtSize(zkus.replace(/ /g, " "), styl.size) > sirka) {
          radky.push(radek);
          radek = slovo;
        } else radek = zkus;
      }
      radky.push(radek);
    }
    return radky.map((r) => r.replace(/ /g, " "));
  };
  const sirkaTextu = (text: string, styl: Styl) => styl.font.widthOfTextAtSize(text, styl.size);
  const radek = (text: string, styl: Styl, x: number, yy: number) =>
    page.drawText(text, { x, y: VYSKA - yy - styl.size * 0.82, size: styl.size, font: styl.font, color: styl.color });
  /** Odstavec od aktuální pozice; stránkuje po řádcích. */
  const odstavec = (text: string, styl: Styl, x = OKRAJ, sirka = OBSAH) => {
    for (const r of zalom(text, styl, sirka)) {
      misto(styl.lh);
      radek(r, styl, x, y);
      y += styl.lh;
    }
  };
  const obdelnik = (x: number, yy: number, w: number, h: number, barva: RGB, r = 0, okraj?: RGB) => {
    if (!r) {
      page.drawRectangle({ x, y: VYSKA - yy - h, width: w, height: h, color: barva, borderColor: okraj, borderWidth: okraj ? 0.75 : 0 });
      return;
    }
    const cesta = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`;
    page.drawSvgPath(cesta, { x, y: VYSKA - yy, color: barva, borderColor: okraj, borderWidth: okraj ? 0.75 : 0 });
  };
  const cara = (yy: number) => obdelnik(OKRAJ, yy, OBSAH, 0.75, B.line);
  const odrazky = (polozky: string[], styl: Styl = S.text, x = OKRAJ, sirka = OBSAH) => {
    for (const p of polozky) {
      const radky = zalom(p, styl, sirka - 12);
      radky.forEach((r, i) => {
        misto(styl.lh);
        if (i === 0) page.drawCircle({ x: x + 3, y: VYSKA - y - styl.lh / 2 + 1.5, size: 1.5, color: B.accent });
        radek(r, styl, x + 12, y);
        y += styl.lh;
      });
      y += 3;
    }
  };
  const nadpis = (text: string, styl: Styl = S.h2, predtim = 22) => {
    // Nadpis nesmí zůstat sám na konci stránky.
    misto(predtim + styl.lh + 40);
    y += y > OKRAJ ? predtim : 0;
    odstavec(text, styl);
    y += 6;
  };

  // ---------- Hlavička ----------
  novaStrana();
  obdelnik(0, 0, SIRKA, 78, B.brand);
  // Logo: svítící kontrolka a wordmark „fin“ + „kontrolka“.
  page.drawCircle({ x: OKRAJ + 10, y: VYSKA - 32, size: 10, color: B.lime, opacity: 0.18 });
  page.drawCircle({ x: OKRAJ + 10, y: VYSKA - 32, size: 6.5, color: B.lime, opacity: 0.25 });
  page.drawCircle({ x: OKRAJ + 10, y: VYSKA - 32, size: 4.5, color: B.lime });
  const stylLoga = { font: bold, size: 15, color: B.lime, lh: 18 };
  radek("fin", stylLoga, OKRAJ + 28, 24);
  radek("kontrolka", { ...stylLoga, color: B.white }, OKRAJ + 28 + sirkaTextu("fin", stylLoga), 24);
  radek("Kontrola životního pojištění", { font: regular, size: 9.5, color: B.onBrand, lh: 12 }, OKRAJ + 28, 46);
  const datum = `${data.dnes.getDate()}. ${data.dnes.getMonth() + 1}. ${data.dnes.getFullYear()}`;
  const stylDatum = { font: regular, size: 9.5, color: B.onBrand, lh: 12 };
  radek(datum, stylDatum, SIRKA - OKRAJ - sirkaTextu(datum, stylDatum), 34);
  y = 78 + 26;

  const meta = [c.pojistovna, c.produkt, c.pojistneMesicne ? `pojistné ${kc(c.pojistneMesicne)} měsíčně` : null].filter(Boolean).join(" · ");
  if (meta) {
    odstavec(meta, S.tlumeny);
    y += 6;
  }

  // ---------- Verdikt ----------
  const s = souhrn(report, c.pojistneMesicne);
  odstavec(s.veta, S.h1);
  y += 12;
  const pocet = (stav: Finding["stav"]) => report.nalezy.filter((n) => n.stav === stav).length;
  const sirkaBoxu = (OBSAH - 20) / 3;
  (["ok", "hrana", "nedostatecne"] as const).forEach((stav, i) => {
    const x = OKRAJ + i * (sirkaBoxu + 10);
    obdelnik(x, y, sirkaBoxu, 50, B.white, 8, B.line);
    // Kontrolka v barvě stavu, vedle ní počet.
    page.drawCircle({ x: x + 19, y: VYSKA - y - 25, size: 7.5, color: STAV[stav].barva, opacity: 0.18 });
    page.drawCircle({ x: x + 19, y: VYSKA - y - 25, size: 4, color: STAV[stav].barva });
    radek(String(pocet(stav)), { font: bold, size: 20, color: B.ink, lh: 22 }, x + 34, y + 11);
    radek(POPISKY[stav], S.maly, x + 34 + sirkaTextu(String(pocet(stav)), { ...S.h1, size: 20 }) + 8, y + 21);
  });
  y += 50 + 16;

  // ---------- Navrhované úpravy ----------
  const nutne = s.kroky.filter((k) => k.druh === "navysit" || k.druh === "zrusit");
  const keZvazeni = s.kroky.filter((k) => k.druh === "zvazit");
  {
    const vnitrni = OBSAH - 36;
    const titulek = nutne.length ? `${nutne.length} ${tvarUprav(nutne.length)} za celou smlouvu` : "Žádná úprava není nutná";
    const polozky = nutne.length
      ? nutne.map((k) => zalom(`${k.text} (${textZmeny(k.mesicne)})`, S.text, vnitrni - 12))
      : [zalom("Všechna hodnocená rizika pokrývají aspoň nezbytné minimum.", S.text, vnitrni - 12)];
    const dopad = !nutne.length
      ? null
      : s.bilance !== null
        ? `Dopad na pojistné: ${textZmeny(s.bilance)}${
            s.novePojistne !== null && c.pojistneMesicne ? `, z ${kc(c.pojistneMesicne)} na zhruba ${kc(s.novePojistne)}` : ""
          }`
        : "Celkový dopad na pojistné neumíme spočítat, protože smlouva neuvádí ceny jednotlivých pojištění.";
    const radkyDopadu = dopad ? zalom(dopad, S.silny, vnitrni) : [];
    const h =
      18 + 12 + 6 + S.h2.lh + 8 + polozky.reduce((a, p) => a + p.length * S.text.lh + 3, 0) + (radkyDopadu.length ? 8 + radkyDopadu.length * S.silny.lh : 0) + 14;
    misto(h);
    obdelnik(OKRAJ, y, OBSAH, h, B.tint, 10);
    const x = OKRAJ + 18;
    let yy = y + 18;
    radek("NAVRHOVANÉ ÚPRAVY", { font: medium, size: 7.5, color: B.accent, lh: 12 }, x, yy);
    yy += 12 + 6;
    radek(titulek, S.h2, x, yy);
    yy += S.h2.lh + 8;
    for (const p of polozky) {
      p.forEach((r, i) => {
        if (i === 0) page.drawCircle({ x: x + 3, y: VYSKA - yy - S.text.lh / 2 + 1.5, size: 1.5, color: B.accent });
        radek(r, S.text, x + 12, yy);
        yy += S.text.lh;
      });
      yy += 3;
    }
    if (radkyDopadu.length) {
      yy += 8;
      for (const r of radkyDopadu) {
        radek(r, S.silny, x, yy);
        yy += S.silny.lh;
      }
    }
    y += h;
  }

  // ---------- Další peníze / ke zvážení ----------
  if (data.rozpocet?.polozky.length) {
    nadpis("Kam dát další peníze");
    odstavec(`Při celkovém pojistném ${kc(data.rozpocet.celkem)} měsíčně doporučujeme částku nad nutné úpravy rozdělit takto:`, S.tlumeny);
    y += 6;
    odrazky(
      data.rozpocet.polozky.map(
        (p) =>
          `${p.osoba}: ${p.riziko} – navýšit o dalších ${kc(p.navyseni, p.jednotka)} na ${kc(p.vysledne, p.jednotka)} (${p.mesicne === 0 ? V_CENE : `+${kc(p.mesicne)} měsíčně`})`,
      ),
    );
  } else if (keZvazeni.length) {
    nadpis("Ke zvážení");
    odstavec("Tyto úpravy nejsou nezbytné. Přiblížily by krytí plné náhradě příjmu; kolik přidat, záleží na rozpočtu.", S.tlumeny);
    y += 6;
    odrazky(keZvazeni.map((k) => `${k.text} (${textZmeny(k.mesicne)})`));
  }

  // ---------- Podrobné hodnocení ----------
  const LEVY = 292;
  const PRAVY_X = OKRAJ + LEVY + 28;
  const PRAVY = OBSAH - LEVY - 28;
  for (const osoba of [...new Set(report.nalezy.map((n) => n.osoba))]) {
    nadpis(`Podrobné hodnocení · ${osoba}`);
    cara(y);
    for (const n of report.nalezy.filter((x) => x.osoba === osoba)) {
      const { vpravo, doplneni, mate } = popisNalezu(n);
      const radkyTextu = zalom(n.text + doplneni, S.tlumeny, LEVY);
      // Když se popisek stupnice nevejde vedle "Máte", jde pod něj.
      const vedle = sirkaTextu(mate, { ...S.silny, size: 9 }) + 10 + sirkaTextu(vpravo, S.maly) <= PRAVY;
      const h = Math.max(S.h3.lh + 5 + radkyTextu.length * S.tlumeny.lh, 6 + 10 + 12 + (vedle ? 0 : 12)) + 24;
      misto(h);
      let yy = y + 12;
      // Název rizika a štítek se stavem.
      radek(n.riziko, S.h3, OKRAJ, yy);
      const stitek = { font: medium, size: 7.5, color: STAV[n.stav].barva, lh: 10 };
      const sx = OKRAJ + sirkaTextu(n.riziko, S.h3) + 8;
      const sw = sirkaTextu(POPISKY[n.stav], stitek) + 12;
      if (sx + sw <= OKRAJ + LEVY) {
        obdelnik(sx, yy + 0.5, sw, 13, STAV[n.stav].pozadi, 6.5);
        radek(POPISKY[n.stav], stitek, sx + 6, yy + 3.2);
      }
      yy += S.h3.lh + 5;
      for (const r of radkyTextu) {
        radek(r, S.tlumeny, OKRAJ, yy);
        yy += S.tlumeny.lh;
      }
      // Stupnice: kolik máte proti optimu, se značkou minima.
      const by = y + 12 + 4;
      const podil = (x: number) => (n.optimum > 0 ? Math.min(1, x / n.optimum) : 0);
      obdelnik(PRAVY_X, by, PRAVY, 6, B.line, 3);
      if (podil(n.ma) > 0.02) obdelnik(PRAVY_X, by, PRAVY * podil(n.ma), 6, STAV[n.stav].barva, 3);
      if (n.minimum > 0 && n.optimum > 0) obdelnik(PRAVY_X + PRAVY * podil(n.minimum) - 0.75, by - 3, 1.5, 12, B.ink);
      radek(mate, { ...S.silny, size: 9 }, PRAVY_X, by + 14);
      if (vedle) radek(vpravo, S.maly, PRAVY_X + PRAVY - sirkaTextu(vpravo, S.maly), by + 14.5);
      else radek(vpravo, S.maly, PRAVY_X, by + 27);
      y += h;
      cara(y);
    }
  }

  // ---------- Poznámky ----------
  if (report.varovani.length) {
    nadpis("Na co si dát pozor");
    odrazky(report.varovani);
  }
  nadpis("Z čeho hodnocení vychází");
  odrazky(report.predpoklady);
  if (data.podminky) {
    nadpis("Co říkají pojistné podmínky");
    odstavec(data.podminky.uvod, S.tlumeny);
    for (const p of data.podminky.poznamky.filter((x) => x.dobre.length || x.pozor.length)) {
      nadpis(p.nadpis, S.h3, 12);
      odrazky(p.dobre);
      if (p.pozor.length) {
        misto(S.silny.lh + 20);
        odstavec("Na co si dát pozor:", S.silny);
        y += 3;
        odrazky(p.pozor);
      }
    }
  }

  // ---------- Upozornění ----------
  {
    const radky = zalom(UPOZORNENI, S.maly, OBSAH - 28);
    const h = radky.length * S.maly.lh + 24;
    misto(h + 18);
    y += 18;
    obdelnik(OKRAJ, y, OBSAH, h, B.white, 8, B.line);
    radky.forEach((r, i) => radek(r, S.maly, OKRAJ + 14, y + 12 + i * S.maly.lh));
    y += h;
  }

  // ---------- Patička na každé straně ----------
  const strany = doc.getPages();
  strany.forEach((p, i) => {
    page = p;
    cara(VYSKA - 40);
    radek("Orientační hodnocení, nenahrazuje finanční poradenství. Vytvořeno ve vašem prohlížeči.", { ...S.maly, size: 7.5 }, OKRAJ, VYSKA - 30);
    const cislo = `Strana ${i + 1} z ${strany.length}`;
    radek(cislo, { ...S.maly, size: 7.5 }, SIRKA - OKRAJ - sirkaTextu(cislo, { ...S.maly, size: 7.5 }), VYSKA - 30);
  });

  return doc.save();
}
