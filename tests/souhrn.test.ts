import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT, DEMO_PROFILE } from "../src/zivotni/demo";
import { evaluate } from "../src/zivotni/evaluate";
import { sloupceShrnuti, souhrn, vycetOsob } from "../src/zivotni/souhrn";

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

describe("sloupce shrnutí", () => {
  const nalez = (osoba: string, riziko: string, ma: number, minimum: number) =>
    ({ osoba, riziko, stav: "nedostatecne", ma, minimum, optimum: minimum * 2, jednotka: "Kč", text: "" }) as const;

  it("stejné připojištění u více osob je jeden řádek s výčtem osob", () => {
    const r = sloupceShrnuti({
      nalezy: [nalez("Pojištěný 1", "Závažná onemocnění", 230_000, 300_000), nalez("Pojištěný 2", "Invalidita I. stupně", 0, 180_000)],
      uspory: [
        { osoba: "Pojištěný 1", nazev: "Denní odškodné", pojistne: 100 },
        { osoba: "Pojištěný 2", nazev: "Denní odškodné", pojistne: 100 },
        { osoba: "Pojištěný 3", nazev: "Denní odškodné", pojistne: 100 },
        { osoba: "Pojištěný 2", nazev: "Hospitalizace", pojistne: 50 },
      ],
      varovani: [],
      predpoklady: [],
    });
    expect(r.malyUzitek).toEqual([
      { text: "Denní odškodné", osoby: "Pojištěný 1, 2, 3" },
      { text: "Hospitalizace", osoby: "Pojištěný 2" },
    ]);
    // Řadí se podle závažnosti, ne podle osob.
    expect(r.podMinimem.map((x) => x.osoby).sort()).toEqual(["Pojištěný 1", "Pojištěný 2"]);
    expect(r.podMinimem.find((x) => x.osoby === "Pojištěný 2")?.text).toMatch(/^Invalidita I\. stupně chybí, minimum je 180\s000 Kč\.$/);
  });

  it("různorodá označení osob jen spojí čárkou", () => {
    expect(vycetOsob(["Pojištěný 1", "Dítě 2"])).toBe("Pojištěný 1, Dítě 2");
    expect(vycetOsob(["Pojištěný 2"])).toBe("Pojištěný 2");
  });
});
