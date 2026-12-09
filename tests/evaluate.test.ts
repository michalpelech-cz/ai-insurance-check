import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT, DEMO_PROFILE } from "../src/zivotni/demo";
import { evaluate, hrubaMzda, invalidniDuchod, kapitalizace, nemocenskeDen, sirotciDuchod, vdovskyDuchod } from "../src/zivotni/evaluate";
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

describe("státní dávky podle zveřejněných parametrů", () => {
  const zamestnanec = (prijem: number) => ({ prijem, status: "zamestnanec" as const, nemocenske: false, vymerovaciZaklad: null });

  it("dopočítá hrubou mzdu z čisté", () => {
    // 50 000 hrubého: pojistné 5 800, daň 7 500 − sleva 2 570 → čistého 39 270.
    expect(Math.round(hrubaMzda(39_270))).toBe(50_000);
    // U nízké mzdy sleva pokryje celou daň.
    expect(Math.round(hrubaMzda(8_840))).toBe(10_000);
    // Nad trojnásobkem průměrné mzdy platí sazba 23 %.
    expect(hrubaMzda(110_395 + 6_540)).toBeCloseTo(156_901, -1);
  });

  it("nemocenské odpovídá příkladu ČSSZ: denní základ 300 Kč dá 162 Kč denně", () => {
    expect(nemocenskeDen(9_125)).toBe(162);
    expect(nemocenskeDen(9_000)).toBe(161);
  });

  it("nemocenské redukuje denní základ nad první hranicí", () => {
    // 60 000 Kč měsíčně: denní základ 1 972,60 → 1 633 × 0,9 + 339,60 × 0,6 = 1 673,46 → 1 674 → 60 % = 1 004,4.
    expect(nemocenskeDen(60_000)).toBe(1005);
  });

  it("invalidní důchod má zaručenou nejnižší procentní výměru", () => {
    const a = zamestnanec(0);
    expect(invalidniDuchod(a, 3)).toBe(9_800);
    expect(invalidniDuchod(a, 2)).toBe(7_350);
    expect(invalidniDuchod(a, 1)).toBe(6_533);
  });

  it("pozůstalostní důchody jsou 50 % a 40 % procentní výměry plus základní výměra", () => {
    const a = zamestnanec(39_270);
    const procentni = invalidniDuchod(a, 3) - 4_900;
    expect(vdovskyDuchod(a)).toBe(Math.round(procentni * 0.5 + 4_900));
    expect(sirotciDuchod(a)).toBe(Math.round(procentni * 0.4 + 4_900));
  });
});

describe("smrt", () => {
  const bezDeti = { ...DEMO_PROFILE, vekNejmladsihoDitete: null };
  const smlouvaBezDeti = { ...DEMO_CONTRACT, osoby: DEMO_CONTRACT.osoby.filter((o) => o.role === "dospely") };
  const smrt = (c = DEMO_CONTRACT, p = DEMO_PROFILE) => {
    const n = evaluate(c, p).nalezy.find((x) => x.osoba === "Pojištěný 1" && x.riziko === "Smrt");
    if (!n) throw new Error("Chybí nález");
    return n;
  };

  it("optimum vychází z trojnásobku ročního příjmu a není pod minimem", () => {
    const n = smrt();
    expect(n.optimum).toBeGreaterThanOrEqual(n.minimum);
    expect(n.optimum).toBeGreaterThanOrEqual(Math.round((36 * DEMO_PROFILE.dospeli[0].prijem) / 100_000) * 100_000);
    expect(n.text).toContain("Ministerstvo financí");
  });

  it("bez dětí počítá vdovský důchod jen jeden rok", () => {
    const n = smrt(smlouvaBezDeti, bezDeti);
    expect(n.text).toContain("jen rok");
    expect(n.text).not.toContain("sirotčí");
  });

  it("s dětmi uvádí vdovský i sirotčí důchod", () => {
    expect(smrt().text).toContain("vdovský a sirotčí důchod");
  });
});

describe("měsíční renta", () => {
  const sRentou = (uprava: Partial<(typeof DEMO_CONTRACT.osoby)[0]["pojisteni"][0]>) => ({
    ...DEMO_CONTRACT,
    osoby: DEMO_CONTRACT.osoby.map((o, i) =>
      i === 0
        ? {
            ...o,
            pojisteni: [
              {
                kod: null,
                nazev: "Renta",
                typ: "invalidita" as const,
                castka: 10_000,
                jednotka: "mesicni" as const,
                klesajici: false,
                rocniPokles: null,
                kryjeSmrt: false,
                invaliditaStupne: [3],
                pojistneMesicne: null,
                doba: null,
                ...uprava,
              },
            ],
          }
        : o,
    ),
  });
  const nalez = (c: typeof DEMO_CONTRACT, riziko: string) => {
    const n = evaluate(c, DEMO_PROFILE).nalezy.find((x) => x.osoba === "Pojištěný 1" && x.riziko === riziko);
    if (!n) throw new Error("Chybí nález");
    return n;
  };

  it("rentu při invaliditě přepočítá na jednorázovou částku a řekne to", () => {
    const n = nalez(sRentou({}), "Invalidita III. stupně");
    const vek = DEMO_CONTRACT.osoby[0].vek ?? 40;
    expect(n.ma).toBe(Math.round(kapitalizace(10_000, 65 - vek)));
    expect(n.vyhrada).toContain("měsíční renta");
  });

  it("měsíční dávku při pracovní neschopnosti převede na denní", () => {
    const n = nalez(sRentou({ typ: "pracovni_neschopnost", invaliditaStupne: [], castka: 15_000 }), "Pracovní neschopnost");
    expect(n.ma).toBe(500);
  });
});

describe("stáří smlouvy", () => {
  const dnes = new Date("2026-12-09");
  const varovani = (pocatek: string | null) => evaluate({ ...DEMO_CONTRACT, pocatekPojisteni: pocatek }, DEMO_PROFILE, dnes).varovani;

  it("u smlouvy starší pěti let upozorní na kupní sílu částek", () => {
    expect(varovani("2019-03-01").some((v) => v.includes("roce 2019") && v.includes("kupní sílu"))).toBe(true);
  });

  it("u novější smlouvy nebo bez data počátku mlčí", () => {
    expect(varovani("2023-03-01").some((v) => v.includes("kupní sílu"))).toBe(false);
    expect(varovani(null).some((v) => v.includes("kupní sílu"))).toBe(false);
  });
});
