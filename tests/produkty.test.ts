import { describe, expect, it } from "vitest";
import generali from "../data/produkty/generali-bel-mondo-20-rizikove-0006.json";
import { DEMO_CONTRACT } from "../src/zivotni/demo";
import { najdiProdukt, type ProductRecord, podminkyProSmlouvu } from "../src/zivotni/produkty";

const DB = [generali as unknown as ProductRecord];
const smlouva = { ...DEMO_CONTRACT, pojistovna: "Generali Česká pojišťovna a.s.", produkt: "Rizikové životní pojištění Bel Mondo 20" };

describe("databáze produktů", () => {
  it("najde produkt podle pojišťovny a názvu bez ohledu na diakritiku a velikost písmen", () => {
    expect(najdiProdukt(smlouva, DB)?.produkt).toContain("Bel Mondo 20");
    expect(najdiProdukt({ ...smlouva, pojistovna: "GENERALI CESKA POJISTOVNA" }, DB)).not.toBeNull();
  });

  it("nenajde nic pro neznámý produkt", () => {
    expect(najdiProdukt(DEMO_CONTRACT, DB)).toBeNull();
    expect(najdiProdukt({ ...smlouva, produkt: "Můj život" }, DB)).toBeNull();
  });

  it("ukáže jen podmínky pojištění, která ve smlouvě jsou", () => {
    const nadpisy = podminkyProSmlouvu(smlouva, DB[0]).poznamky.map((p) => p.nadpis);
    expect(nadpisy).toContain("Pracovní neschopnost");
    expect(nadpisy).toContain("Invalidita");
    expect(nadpisy).not.toContain("Kombinované pojištění");

    const bezPN = { ...smlouva, osoby: smlouva.osoby.map((o) => ({ ...o, pojisteni: o.pojisteni.filter((c) => c.typ !== "pracovni_neschopnost") })) };
    expect(podminkyProSmlouvu(bezPN, DB[0]).poznamky.map((p) => p.nadpis)).not.toContain("Pracovní neschopnost");
  });

  it("u pracovní neschopnosti upozorní na výluku psychických diagnóz", () => {
    const pn = podminkyProSmlouvu(smlouva, DB[0]).poznamky.find((p) => p.nadpis === "Pracovní neschopnost")!;
    expect(pn.pozor.join(" ")).toContain("F30–F99");
  });
});
