import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT } from "../src/zivotni/demo";
import { neniCoHodnotit, skoncilo } from "../src/zivotni/krok-smlouva";
import { druhDokumentu, mluviOPojisteni, vypadaJakoSmlouva } from "../src/zivotni/rozpoznani";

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
    expect(druhDokumentu(AUTO)).toBe("jine_pojisteni");
    expect(mluviOPojisteni(AUTO)).toBe(true);
  });

  it("pojistné podmínky pozná podle článků a toho, že v nich není žádná osoba", () => {
    const clanek = (n: number) =>
      `Článek ${n} – Pojištění invalidity. Tyto pojistné podmínky upravují pojištění pro případ smrti a invalidity pojištěného. Pojistitel poskytne pojistné plnění.`;
    const podminky = `Všeobecné pojistné podmínky pro životní pojištění\n${Array.from({ length: 25 }, (_, i) => clanek(i + 1)).join("\n")}`;
    expect(druhDokumentu(podminky)).toBe("podminky");
    // Smlouva s přiloženými podmínkami zůstává smlouvou: je v ní pojištěná osoba.
    expect(druhDokumentu(`${SMLOUVA}\n[Osoba: žena, věk 38 let]\n${podminky}`)).toBe("smlouva");
    expect(druhDokumentu(`${SMLOUVA}\nRodné číslo: 000000/0000\n${podminky}`)).toBe("smlouva");
  });

  it("slovenskou a anglickou smlouvu označí jako cizojazyčnou", () => {
    expect(druhDokumentu("Poistná zmluva č. 1. Poistník a poistený. Poistenie smrti, poistná suma 10 000 EUR. Poistné 20 EUR.")).toBe("cizi_jazyk");
    expect(druhDokumentu("Life insurance policy. The policyholder and the insured person. Sum insured 100,000. Insurance premium 20.")).toBe("cizi_jazyk");
  });
});

describe("kontroly po přečtení smlouvy", () => {
  const bezKryti = { ...DEMO_CONTRACT, osoby: DEMO_CONTRACT.osoby.map((o) => ({ ...o, pojisteni: [] })) };
  const jenDite = { ...DEMO_CONTRACT, osoby: DEMO_CONTRACT.osoby.map((o) => ({ ...o, role: "dite" as const })) };

  it("smlouvu bez pojištění nebo bez dospělého nepustí k hodnocení", () => {
    expect(neniCoHodnotit(DEMO_CONTRACT)).toBeNull();
    expect(neniCoHodnotit(bezKryti)).toContain("žádné pojištění");
    expect(neniCoHodnotit({ ...DEMO_CONTRACT, osoby: [] })).toContain("žádné pojištění");
    expect(neniCoHodnotit(jenDite)).toContain("žádného dospělého");
  });

  it("upozorní na pojištění, které už skončilo", () => {
    const dnes = new Date(2026, 11, 8);
    expect(skoncilo({ ...DEMO_CONTRACT, konecPojisteni: "2024-03-12" }, dnes)).toBe("12. 3. 2024");
    expect(skoncilo({ ...DEMO_CONTRACT, konecPojisteni: "2026-12-08" }, dnes)).toBeNull();
    expect(skoncilo({ ...DEMO_CONTRACT, konecPojisteni: "2054-12-31" }, dnes)).toBeNull();
    expect(skoncilo({ ...DEMO_CONTRACT, konecPojisteni: null }, dnes)).toBeNull();
  });
});
