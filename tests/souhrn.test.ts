import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT, DEMO_PROFILE } from "../src/demo";
import { evaluate } from "../src/evaluate";
import { souhrn } from "../src/souhrn";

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
