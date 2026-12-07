import { describe, expect, it } from "vitest";
import { prehledOsoby, spolecnaDoba } from "../src/zivotni/prehled";
import type { Coverage, Person } from "../src/zivotni/schema";

const p = (x: Partial<Coverage>): Coverage => ({
  kod: null,
  nazev: "Pojištění",
  typ: "jine",
  castka: 0,
  jednotka: "jednorazove",
  klesajici: false,
  rocniPokles: null,
  kryjeSmrt: false,
  invaliditaStupne: [],
  pojistneMesicne: null,
  doba: null,
  ...x,
});
const osoba = (pojisteni: Coverage[], role: Person["role"] = "dospely"): Person => ({
  oznaceni: "Pojištěný 1",
  role,
  vek: 38,
  pohlavi: "muz",
  pojisteni,
});
const forma = (c: Coverage) => (c.klesajici ? "Klesající částka" : "Pevná částka");

describe("přehled plnění", () => {
  it("dvě pojištění smrti sečte a ukáže obě jako položky", () => {
    const o = osoba([
      p({ nazev: "Smrt – klesající", typ: "smrt", kryjeSmrt: true, castka: 1_916_669, klesajici: true }),
      p({ nazev: "Smrt – pevná", typ: "smrt", kryjeSmrt: true, castka: 100_000, doba: "do 12. 3. 2043" }),
    ]);
    const smrt = prehledOsoby(o, "do 12. 3. 2048", forma).skupiny[0];
    expect(smrt.souhrn).toEqual({ castka: 2_016_669, jednotka: "jednorazove" });
    expect(smrt.polozky.map((x) => x.nadpis)).toEqual(["Klesající částka", "Pevná částka"]);
    expect(smrt.polozky[1].vyjimka).toBe("do 12. 3. 2043");
    expect(smrt.polozky[0].vyjimka).toBeNull();
  });

  it("jedno pojištění invalidity na všechny stupně je jeden řádek", () => {
    const o = osoba([p({ nazev: "Invalidita 1+2+3", typ: "invalidita", invaliditaStupne: [3, 1, 2], castka: 766_669, klesajici: true })]);
    const inv = prehledOsoby(o, null, forma).skupiny.find((s) => s.nadpis.startsWith("Invalidita"))!;
    expect(inv.jedina).toBe(true);
    expect(inv.nadpis).toBe("Invalidita I., II. a III. stupně");
    expect(inv.pod).toBe("Klesající částka · Invalidita 1+2+3");
  });

  it("invaliditu po stupních řadí od nejtěžšího a doplní nesjednaný stupeň", () => {
    const o = osoba([
      p({ nazev: "Invalidita II.", typ: "invalidita", invaliditaStupne: [2], castka: 500_000 }),
      p({ nazev: "Invalidita III.", typ: "invalidita", invaliditaStupne: [3], castka: 1_000_000 }),
    ]);
    const inv = prehledOsoby(o, null, forma).skupiny.find((s) => s.nadpis === "Invalidita")!;
    expect(inv.souhrn).toEqual({ text: "podle stupně" });
    expect(inv.polozky.map((x) => x.nadpis)).toEqual(["III. stupeň", "II. stupeň", "I. stupeň"]);
    expect(inv.polozky[2]).toMatchObject({ index: null, pod: "není sjednána" });
    expect(inv.polozky[0].index).toBe(1);
  });

  it("trvalé následky nesčítá a varianty pojmenuje podle progrese", () => {
    const o = osoba([
      p({ nazev: "Trvalé následky úrazu s progresí 850 % od 0,5 %", typ: "trvale_nasledky", castka: 1_000_000 }),
      p({ nazev: "Trvalé následky úrazu s progresí 850 % od 10 %", typ: "trvale_nasledky", castka: 1_000_000 }),
    ]);
    const tn = prehledOsoby(o, null, forma).skupiny.find((s) => s.nadpis === "Trvalé následky úrazu")!;
    expect(tn.souhrn).toEqual({ text: "2 varianty" });
    expect(tn.polozky.map((x) => x.nadpis)).toEqual(["Progrese 850 %, od 0,5 %", "Progrese 850 %, od 10 %"]);
  });

  it("nehodnocená připojištění dává stranou a chybějící hlavní rizika nechá vidět", () => {
    const o = osoba([p({ nazev: "Karcinom in situ", castka: 50_000 }), p({ nazev: "Smrt", typ: "smrt", kryjeSmrt: true, castka: 1 })]);
    const v = prehledOsoby(o, null, forma);
    expect(v.nehodnocene.map((x) => x.nadpis)).toEqual(["Karcinom in situ"]);
    expect(v.skupiny.filter((s) => s.pod === "není sjednáno").map((s) => s.nadpis)).toEqual([
      "Invalidita",
      "Závažná onemocnění",
      "Pracovní neschopnost",
    ]);
  });

  it("dítě má jednu skupinu a sčítají se jen jednorázové částky", () => {
    const o = osoba(
      [
        p({ nazev: "Trvalé následky úrazu", typ: "trvale_nasledky", castka: 500_000 }),
        p({ nazev: "Závažná onemocnění dítěte", typ: "zavazna_onemocneni", castka: 100_000 }),
        p({ nazev: "Denní odškodné", typ: "denni_odskodne", castka: 200, jednotka: "denni" }),
      ],
      "dite",
    );
    const v = prehledOsoby(o, null, forma);
    expect(v.skupiny).toHaveLength(1);
    expect(v.skupiny[0].souhrn).toEqual({ castka: 600_000, jednotka: "jednorazove" });
    expect(v.skupiny[0].polozky).toHaveLength(3);
  });

  it("společná doba je ta nejčastější", () => {
    const c = {
      osoby: [osoba([p({ doba: "do 2048" }), p({ doba: "do 2048" }), p({ doba: "do 2043" }), p({})])],
    } as Parameters<typeof spolecnaDoba>[0];
    expect(spolecnaDoba(c)).toBe("do 2048");
  });
});
