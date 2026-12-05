import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT, DEMO_PROFILE } from "../src/demo";
import { evaluate, invalidniDuchod, kapitalizace } from "../src/evaluate";

const najdi = (osoba: string, riziko: string, profile = DEMO_PROFILE) => {
  const n = evaluate(DEMO_CONTRACT, profile).nalezy.find((x) => x.osoba === osoba && x.riziko === riziko);
  if (!n) throw new Error(`Chybí nález ${osoba} / ${riziko}`);
  return n;
};

describe("evaluate", () => {
  it("sečte krytí invalidity přes všechna pojištění daného stupně", () => {
    expect(najdi("Pojištěný 1", "Invalidita III. stupně").ma).toBe(3_000_000);
    expect(najdi("Pojištěný 1", "Invalidita II. stupně").ma).toBe(1_000_000);
    expect(najdi("Pojištěný 1", "Invalidita I. stupně").ma).toBe(0);
  });

  it("označí živitele s hypotékou a nízkou invaliditou II. stupně jako nedostatečně krytého", () => {
    const n = najdi("Pojištěný 1", "Invalidita II. stupně");
    expect(n.stav).toBe("nedostatecne");
    expect(n.minimum).toBeGreaterThanOrEqual(DEMO_PROFILE.dluhy);
    expect(n.cenaDoplneni).toBeGreaterThan(0);
  });

  it("nevyžaduje minimum tam, kde domácnost vyjde z příjmu partnera", () => {
    expect(najdi("Pojištěný 2", "Invalidita III. stupně").minimum).toBe(0);
    expect(najdi("Pojištěný 2", "Smrt").minimum).toBe(0);
  });

  it("nehodnotí pracovní neschopnost u osoby na rodičovské", () => {
    const rizika = evaluate(DEMO_CONTRACT, DEMO_PROFILE).nalezy.filter((n) => n.osoba === "Pojištěný 2").map((n) => n.riziko);
    expect(rizika).not.toContain("Pracovní neschopnost");
  });

  it("s velkými rezervami nepovažuje pracovní neschopnost za nezbytnou", () => {
    expect(najdi("Pojištěný 1", "Pracovní neschopnost").minimum).toBeGreaterThan(0);
    const bohaty = { ...DEMO_PROFILE, rezervy: 2_000_000 };
    expect(najdi("Pojištěný 1", "Pracovní neschopnost", bohaty).minimum).toBe(0);
  });

  it("vypíše pojištění s malým užitkem", () => {
    const { uspory } = evaluate(DEMO_CONTRACT, DEMO_PROFILE);
    expect(uspory.reduce((s, u) => s + u.pojistne, 0)).toBe(440);
  });

  it("varuje před investiční složkou", () => {
    const r = evaluate({ ...DEMO_CONTRACT, typProduktu: "investicni" }, DEMO_PROFILE);
    expect(r.varovani.some((v) => v.includes("investiční"))).toBe(true);
  });
});

describe("výpočty", () => {
  it("invalidní důchod klesá se stupněm a obsahuje základní výměru", () => {
    const a = DEMO_PROFILE.dospeli[0];
    expect(invalidniDuchod(a, 3)).toBeGreaterThan(invalidniDuchod(a, 2));
    expect(invalidniDuchod(a, 2)).toBeGreaterThan(invalidniDuchod(a, 1));
    expect(invalidniDuchod(a, 1)).toBeGreaterThan(4900);
  });
  it("kapitalizace je nižší než prostý součet plateb", () => {
    expect(kapitalizace(10_000, 20)).toBeLessThan(10_000 * 12 * 20);
    expect(kapitalizace(0, 20)).toBe(0);
  });
});

describe("doplnění invalidity na minimum", () => {
  it("navýšení II. stupně kumulativním připojištěním zvedne i III. stupeň", () => {
    const { nalezy } = evaluate(DEMO_CONTRACT, DEMO_PROFILE);
    const ii = nalezy.find((n) => n.osoba === "Pojištěný 1" && n.stupen === 2)!;
    const iii = nalezy.find((n) => n.osoba === "Pojištěný 1" && n.stupen === 3)!;
    expect(ii.poNutnychUpravach).toBe(ii.minimum);
    const kryjeOba = ii.moznosti!.some((m) => m.stupne.includes(2) && m.stupne.includes(3));
    if (kryjeOba) expect(iii.poNutnychUpravach).toBe(iii.ma + (ii.minimum - ii.ma));
  });
});
