import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT, DEMO_PROFILE } from "../src/zivotni/demo";
import { evaluate } from "../src/zivotni/evaluate";
import { souhrn } from "../src/zivotni/souhrn";

const report = evaluate(DEMO_CONTRACT, DEMO_PROFILE);
const s = souhrn(report, DEMO_CONTRACT.pojistneMesicne);

describe("souhrn", () => {
  it("vybere nejvýše tři problémy a nedostatečná krytí dá před ta na hraně", () => {
    expect(s.problemy.length).toBeGreaterThan(0);
    expect(s.problemy.length).toBeLessThanOrEqual(3);
    expect(s.verdikt).toBe("vazne");
    expect(s.problemy[0].text).toContain("Chybí");
  });

  it("navrhne navýšení každého nedostatečného rizika a zrušení málo užitečných pojištění", () => {
    const nedostatky = report.nalezy.filter((n) => n.stav === "nedostatecne").length;
    expect(s.kroky.filter((k) => k.druh === "navysit")).toHaveLength(nedostatky);
    expect(s.kroky.filter((k) => k.druh === "zrusit")).toHaveLength(report.uspory.length);
  });

  it("bilance je součet navýšení a úspor, kroky ke zvážení do ní nepatří", () => {
    const ocekavana = s.kroky
      .filter((k) => k.druh !== "zvazit")
      .reduce((x, k) => x + (k.mesicne ?? 0), 0);
    expect(s.bilance).toBe(ocekavana);
    expect(s.novePojistne).toBe(DEMO_CONTRACT.pojistneMesicne! + ocekavana);
  });

  it("bez známé ceny navýšení bilanci neuvádí", () => {
    const bezCen = {
      ...report,
      nalezy: report.nalezy.map((n) => ({ ...n, cenaDoplneni: null })),
    };
    expect(souhrn(bezCen, 2000).bilance).toBeNull();
    expect(souhrn(bezCen, 2000).novePojistne).toBeNull();
  });

  it("smlouvu bez mezer pochválí a nic nenavrhuje navyšovat", () => {
    const vPoradku = { ...report, uspory: [], nalezy: report.nalezy.map((n) => ({ ...n, stav: "ok" as const })) };
    const r = souhrn(vPoradku, 2000);
    expect(r.verdikt).toBe("dobre");
    expect(r.kroky).toHaveLength(0);
    expect(r.problemy).toHaveLength(0);
  });
});

import { rozdelRozpocet } from "../src/zivotni/souhrn";

describe("rozdelRozpocet", () => {
  it("nepřekročí částku, která je k dispozici", () => {
    for (const castka of [0, 100, 300, 1000]) {
      expect(rozdelRozpocet(report.nalezy, castka).vycerpano).toBeLessThanOrEqual(castka + 1);
    }
    expect(rozdelRozpocet(report.nalezy, 0).polozky).toHaveLength(0);
  });

  it("s větším rozpočtem přidá víc a rozdělí ho mezi více rizik", () => {
    const maly = rozdelRozpocet(report.nalezy, 200);
    const velky = rozdelRozpocet(report.nalezy, 1000);
    expect(velky.vycerpano).toBeGreaterThan(maly.vycerpano);
    expect(velky.polozky.length).toBeGreaterThan(1);
  });

  it("nenavyšuje nad optimum a nedostatečná rizika počítá až od minima", () => {
    const { polozky } = rozdelRozpocet(report.nalezy, 100_000);
    for (const p of polozky) {
      expect(p.vysledne).toBeLessThanOrEqual(p.optimum);
      const n = report.nalezy.find((x) => x.osoba === p.osoba && x.riziko === p.riziko)!;
      expect(p.vysledne - p.navyseni).toBe(n.poNutnychUpravach);
    }
  });

  it("bez sazeb ve smlouvě nic nerozdělí", () => {
    const bezSazeb = report.nalezy.map((n) => ({ ...n, sazba: null, moznosti: [] }));
    expect(rozdelRozpocet(bezSazeb, 1000).polozky).toHaveLength(0);
  });
});

describe("společné počítání stupňů invalidity", () => {
  const riziko = (stupen: 1 | 2 | 3, ma: number, minimum: number, moznosti: { stupne: number[]; sazba: number }[]) => ({
    osoba: "Pojištěný 1",
    riziko: `Invalidita ${["I.", "II.", "III."][stupen - 1]} stupně`,
    stav: "hrana" as const,
    ma,
    minimum,
    optimum: 2_000_000,
    jednotka: "Kč" as const,
    text: "",
    cenaDoplneni: null,
    sazba: 0.0001,
    poNutnychUpravach: ma,
    stupen,
    moznosti,
  });

  it("kumulativní připojištění zvedne oba stupně za jednu cenu", () => {
    const m = [{ stupne: [2, 3], sazba: 0.0001 }];
    const { polozky, vycerpano } = rozdelRozpocet([riziko(3, 0, 0, m), riziko(2, 0, 0, m)], 100);
    expect(polozky).toHaveLength(2);
    expect(polozky.every((p) => p.navyseni === 1_000_000)).toBe(true);
    expect(vycerpano).toBe(100);
  });

  it("samostatné stupně se platí každý zvlášť", () => {
    const m = [{ stupne: [3], sazba: 0.0001 }, { stupne: [2], sazba: 0.0001 }];
    const { polozky, vycerpano } = rozdelRozpocet([riziko(3, 0, 0, m), riziko(2, 0, 0, m)], 100);
    expect(polozky.reduce((x, p) => x + p.navyseni, 0)).toBe(1_000_000);
    expect(polozky.every((p) => p.mesicne > 0)).toBe(true);
    expect(vycerpano).toBe(100);
  });
});
