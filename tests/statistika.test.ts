import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT, DEMO_PROFILE } from "../src/zivotni/demo";
import { evaluate } from "../src/zivotni/evaluate";
import { pasmoVeku, StatistikaSchema, zaznamStatistiky } from "../src/zivotni/statistika";

const zaznam = () =>
  zaznamStatistiky(DEMO_CONTRACT, DEMO_PROFILE, evaluate(DEMO_CONTRACT, DEMO_PROFILE), new Date(2026, 11, 7));

describe("anonymní záznam pro statistiky", () => {
  it("projde vlastním schématem a nese jen měsíc", () => {
    const z = zaznam();
    expect(StatistikaSchema.safeParse(z).success).toBe(true);
    expect(z.mesic).toBe("2026-12");
  });

  it("údaje z dotazníku nese jen jako pásma", () => {
    const z = zaznam();
    expect(z.domacnost).toEqual({
      vydaje: "40–60 tis. Kč",
      dluhy: "2–5 mil. Kč",
      rezervy: "6–12 měsíců",
      maDeti: true,
      nejmladsiDite: "0–5",
    });
    expect(z.osoby.map((o) => o.prijem)).toEqual(["60–80 tis. Kč", "20–40 tis. Kč", null]);
    expect(z.osoby.map((o) => o.vek)).toEqual(["30–39", "30–39", "0–5"]);
    expect(JSON.stringify(z)).not.toContain(String(DEMO_PROFILE.dluhy));
  });

  it("neobsahuje označení osob ze smlouvy", () => {
    const z = zaznam();
    expect(Object.keys(z.osoby[0])).not.toContain("oznaceni");
  });

  it("zaokrouhluje pojistné částky", () => {
    for (const o of zaznam().osoby)
      for (const p of o.pojisteni) {
        if (p.jednotka === "jednorazove") expect(p.castka % 10_000).toBe(0);
        else expect(p.castka % 50).toBe(0);
      }
  });

  it("věk převádí na pásma", () => {
    expect(pasmoVeku(34)).toBe("30–39");
    expect(pasmoVeku(22)).toBe("18–29");
    expect(pasmoVeku(67)).toBe("60+");
    expect(pasmoVeku(3)).toBe("0–5");
    expect(pasmoVeku(null)).toBeNull();
  });
});
