import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT, DEMO_PROFILE } from "../src/zivotni/demo";
import { evaluate, invalidniDuchod, kapitalizace } from "../src/zivotni/evaluate";
import { nactiSmlouvu } from "../src/zivotni/schema";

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
  });

  it("nevyžaduje minimum tam, kde domácnost vyjde z příjmu partnera", () => {
    expect(najdi("Pojištěný 2", "Invalidita III. stupně").minimum).toBe(0);
    expect(najdi("Pojištěný 2", "Smrt").minimum).toBe(0);
  });

  it("nehodnotí pracovní neschopnost u osoby na rodičovské", () => {
    const rizika = evaluate(DEMO_CONTRACT, DEMO_PROFILE)
      .nalezy.filter((n) => n.osoba === "Pojištěný 2")
      .map((n) => n.riziko);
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
  const invalidita = (profil: typeof DEMO_PROFILE, stupen: string) =>
    evaluate(DEMO_CONTRACT, profil).nalezy.find((n) => n.osoba === "Pojištěný 1" && n.riziko === `Invalidita ${stupen} stupně`)!;

  it("III. stupeň doplní navýšení II. stupně, když je kryje stejné připojištění a II. chybí víc", () => {
    const profil = { ...DEMO_PROFILE, dluhy: 6_000_000, vydaje: 90_000 };
    const ii = invalidita(profil, "II.");
    const iii = invalidita(profil, "III.");
    expect(ii.stav).toBe("nedostatecne");
    expect(iii.stav).toBe("nedostatecne");
    expect(ii.minimum - ii.ma).toBeGreaterThanOrEqual(iii.minimum - iii.ma);
    expect(iii.doplniJinyStupen).toBe(true);
    expect(ii.doplniJinyStupen).toBe(false);
  });

  it("u stupně, který je v pořádku, nic nedoplňuje", () => {
    expect(invalidita(DEMO_PROFILE, "III.").doplniJinyStupen).toBeUndefined();
  });
});

describe("klesající částky", () => {
  const smlouva = structuredClone(DEMO_CONTRACT);
  smlouva.pocatekPojisteni = "2020-06-01";
  const inv3 = smlouva.osoby[0].pojisteni.find((c) => c.kod === "I3")!;
  inv3.rocniPokles = 100_000;

  it("počítá s částkou sníženou o uplynulá výročí", () => {
    const pred = evaluate(smlouva, DEMO_PROFILE, new Date(2026, 4, 31));
    const po = evaluate(smlouva, DEMO_PROFILE, new Date(2026, 5, 1));
    const iii = (r: typeof pred) => r.nalezy.find((n) => n.osoba === "Pojištěný 1" && n.riziko === "Invalidita III. stupně")!.ma;
    expect(iii(pred)).toBe(3_000_000 - 500_000);
    expect(iii(po)).toBe(3_000_000 - 600_000);
  });

  it("bez ročního poklesu nebo počátku nechá částku ze smlouvy", () => {
    const r = evaluate(DEMO_CONTRACT, DEMO_PROFILE, new Date(2040, 0, 1));
    expect(r.nalezy.find((n) => n.osoba === "Pojištěný 1" && n.riziko === "Invalidita III. stupně")!.ma).toBe(3_000_000);
    expect(r.nalezy.find((n) => n.vyhrada)?.vyhrada).toContain("dnešní krytí může být nižší");
    expect(r.varovani.some((v) => v.includes("klesá"))).toBe(false);
  });
});

describe("nactiSmlouvu", () => {
  it("doplní pole, která starší uložené smlouvy nemají", () => {
    const stara = JSON.parse(JSON.stringify(DEMO_CONTRACT));
    delete stara.pocatekPojisteni;
    for (const o of stara.osoby) for (const c of o.pojisteni) delete c.rocniPokles;
    expect(nactiSmlouvu(stara)).toEqual(DEMO_CONTRACT);
  });
});
