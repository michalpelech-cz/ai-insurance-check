import { describe, expect, it } from "vitest";
import { mluviOPojisteni, vypadaJakoSmlouva } from "../src/zivotni/rozpoznani";

const SMLOUVA = `Pojistná smlouva č. 123. Pojistník: [OSOBA 1]. Pojištěný č. 1.
Pojištění smrti – pojistná částka 1 500 000 Kč. Pojištění invalidity III. stupně 2 000 000 Kč.
Pojištění závažných onemocnění 500 000 Kč. Celkové měsíční pojistné 1 211 Kč.`;

const FAKTURA = `Faktura – daňový doklad č. 2026001. Dodavatel: Firma s.r.o., IČ 12345678.
Odběratel: Jiná firma a.s. Datum splatnosti 15. 1. 2026. Položka: Tvorba webu, 40 hodin, 60 000 Kč.
Celkem k úhradě 72 600 Kč včetně DPH. Variabilní symbol 2026001.`;

const AUTO = `Pojistná smlouva o pojištění vozidla. Pojistník, pojistné, pojistná částka.
Povinné ručení s limitem 100 mil. Kč, havarijní pojištění se spoluúčastí 5 %. Pojistné 6 400 Kč ročně.`;

describe("rozpoznání dokumentu", () => {
  it("smlouvu životního pojištění pozná", () => {
    expect(vypadaJakoSmlouva(SMLOUVA)).toBe(true);
    expect(mluviOPojisteni(SMLOUVA)).toBe(true);
  });

  it("pozná ji i bez diakritiky a velkými písmeny", () => {
    expect(vypadaJakoSmlouva(SMLOUVA.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase())).toBe(true);
  });

  it("fakturu odmítne v obou stupních", () => {
    expect(vypadaJakoSmlouva(FAKTURA)).toBe(false);
    expect(mluviOPojisteni(FAKTURA)).toBe(false);
  });

  it("pojištění auta není životní pojištění", () => {
    expect(vypadaJakoSmlouva(AUTO)).toBe(false);
    expect(mluviOPojisteni(AUTO)).toBe(true);
  });
});
