import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT } from "../src/demo";
import { porovnej } from "../src/porovnani";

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
});
