import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT } from "../src/zivotni/demo";
import { porovnej } from "../src/zivotni/porovnani";

describe("porovnej", () => {
  it("stejné smlouvy nemají žádný rozdíl", () => {
    expect(porovnej(DEMO_CONTRACT, structuredClone(DEMO_CONTRACT))).toEqual([]);
  });

  it("najde špatnou částku, chybějící a přebývající pojištění", () => {
    const jina = structuredClone(DEMO_CONTRACT);
    const p = jina.osoby[0].pojisteni;
    p[1].castka += 1;
    const vynechane = p.pop()!;
    jina.osoby[1].pojisteni.push({ ...vynechane, kod: "XX" });
    const rozdily = porovnej(DEMO_CONTRACT, jina);
    expect(rozdily).toHaveLength(3);
    expect(rozdily.some((r) => r.includes("castka"))).toBe(true);
    expect(rozdily.some((r) => r.includes("chybí"))).toBe(true);
    expect(rozdily.some((r) => r.includes("navíc XX"))).toBe(true);
  });

  it("jiný název pojištění se za rozdíl nepočítá", () => {
    const jina = structuredClone(DEMO_CONTRACT);
    jina.osoby[0].pojisteni[0].nazev = "Jinak pojmenováno";
    expect(porovnej(DEMO_CONTRACT, jina)).toEqual([]);
  });

  it("ohlásí jiný počet osob", () => {
    const jina = structuredClone(DEMO_CONTRACT);
    jina.osoby.pop();
    expect(porovnej(DEMO_CONTRACT, jina).some((r) => r.includes("počet osob"))).toBe(true);
  });

  it("pojištění bez kódu spáruje podle pořadí a porovná i jejich hodnoty", () => {
    const jina = structuredClone(DEMO_CONTRACT);
    for (const p of jina.osoby[0].pojisteni) p.kod = "";
    jina.osoby[0].pojisteni[2].castka += 1;
    const rozdily = porovnej(DEMO_CONTRACT, jina);
    const pocet = DEMO_CONTRACT.osoby[0].pojisteni.length;
    expect(rozdily.filter((r) => r.includes("kod má být"))).toHaveLength(pocet);
    expect(rozdily.filter((r) => r.includes("castka"))).toHaveLength(1);
    expect(rozdily.some((r) => r.includes("chybí") || r.includes("navíc"))).toBe(false);
  });
});
