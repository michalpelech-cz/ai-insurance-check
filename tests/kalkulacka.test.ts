import { describe, expect, it } from "vitest";
import { koruny, mesiceMezi, spocitej, type Vstup } from "../src/kalkulacka/dodaneni";

const zaklad: Vstup = { uzavreni: "od2024", mesice: 70, vek: 45, situace: "vypoved", odpocty: 0, prispevky: 0, sazba: 0.15 };

describe("kalkulačka dodanění", () => {
  // Akceptační testy ze specifikace.
  it("po splnění doby i věku se nedodaňuje", () => {
    const v = spocitej({ ...zaklad, mesice: 130, vek: 61, odpocty: 200_000 });
    expect(v).toMatchObject({ dodanuje: false, duvod: "podminky-splneny", dan: 0 });
  });

  it("věk nestačí, když smlouva netrvala dost dlouho", () => {
    const v = spocitej({ ...zaklad, mesice: 70, vek: 61, odpocty: 150_000 });
    expect(v).toMatchObject({ dodanuje: true, p10: 150_000, p6: 0, dan: 22_500, priznani: "nad-limit" });
  });

  it("příspěvky zaměstnavatele znamenají přiznání vždy", () => {
    const v = spocitej({ ...zaklad, uzavreni: "do2023", mesice: 40, odpocty: 10_000, prispevky: 30_000 });
    expect(v).toMatchObject({ dodanuje: true, p10: 10_000, p6: 30_000, dan: 6_000, priznani: "vzdy", limit: 60 });
  });

  it("převod, invalidita třetího stupně a smrt jsou výjimky", () => {
    for (const situace of ["prevod", "invalidita3", "smrt"] as const) {
      expect(spocitej({ ...zaklad, situace, odpocty: 100_000, prispevky: 50_000 })).toMatchObject({ dodanuje: false, duvod: "vyjimka", dan: 0 });
    }
  });

  it("malé odpočty bez příspěvků samy povinnost podat přiznání nezakládají", () => {
    expect(spocitej({ ...zaklad, odpocty: 15_000 })).toMatchObject({ dan: 2_250, priznani: "samostatne-ne" });
    expect(spocitej({ ...zaklad, odpocty: 20_000 }).priznani).toBe("samostatne-ne");
    expect(spocitej({ ...zaklad, odpocty: 20_001 }).priznani).toBe("nad-limit");
  });

  it("bez odpočtů a příspěvků není co dodaňovat", () => {
    expect(spocitej(zaklad)).toMatchObject({ dodanuje: false, duvod: "neni-co-dodanit", dan: 0 });
  });

  it("hranice: doba podle data uzavření, věk 60, sazba 23 %", () => {
    expect(spocitej({ ...zaklad, uzavreni: "do2023", mesice: 60, vek: 60, odpocty: 1 }).dodanuje).toBe(false);
    expect(spocitej({ ...zaklad, uzavreni: "od2024", mesice: 119, vek: 60, odpocty: 1 }).dodanuje).toBe(true);
    expect(spocitej({ ...zaklad, mesice: 120, vek: 59, odpocty: 1 }).dodanuje).toBe(true);
    expect(spocitej({ ...zaklad, odpocty: 100_000, sazba: 0.23 }).dan).toBe(23_000);
  });

  it("počítá celé kalendářní měsíce mezi daty", () => {
    expect(mesiceMezi("2018-03-15", "2026-03-15")).toBe(96);
    expect(mesiceMezi("2018-03-15", "2026-03-14")).toBe(95);
    expect(mesiceMezi("2026-03-15", "2018-03-15")).toBeNull();
    expect(mesiceMezi("", "2026-03-15")).toBeNull();
  });

  it("částky píše s pevnou mezerou", () => {
    expect(koruny(22500)).toBe("22\u00a0500\u00a0Kč");
    expect(koruny(1234567)).toBe("1\u00a0234\u00a0567\u00a0Kč");
    expect(koruny(0)).toBe("0\u00a0Kč");
  });
});
