import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT, DEMO_PROFILE } from "../src/zivotni/demo";
import { evaluate } from "../src/zivotni/evaluate";
import { souhrn } from "../src/zivotni/souhrn";

const report = evaluate(DEMO_CONTRACT, DEMO_PROFILE);
const s = souhrn(report);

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

  it("smlouvu bez mezer pochválí a nic nenavrhuje navyšovat", () => {
    const vPoradku = { ...report, uspory: [], nalezy: report.nalezy.map((n) => ({ ...n, stav: "ok" as const })) };
    const r = souhrn(vPoradku);
    expect(r.verdikt).toBe("dobre");
    expect(r.kroky).toHaveLength(0);
    expect(r.problemy).toHaveLength(0);
  });
});
