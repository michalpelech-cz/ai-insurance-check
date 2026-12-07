import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT } from "../src/zivotni/demo";
import { naZaznam, typySmlouvy, vypadaJakoSmlouva, type Podminky } from "../src/zivotni/podminky";
import { podminkyProSmlouvu } from "../src/zivotni/produkty";

const PODMINKY: Podminky = {
  jsouToPodminky: true,
  pojistovna: "Ukázková pojišťovna",
  produkt: "Rizikové životní pojištění",
  verze: ["VPP-2024"],
  obecne: ["Bez plnění při sebevraždě do dvou let od počátku (čl. 9)."],
  sekce: [
    {
      typ: "invalidita",
      pojistnaUdalost: "Rozhodnutí ČSSZ o přiznání invalidity (čl. 20).",
      cekaciDoba: null,
      vyplata: null,
      progrese: null,
      maximalniDobaPlneni: null,
      osvcBezNemocenske: null,
      omezeni: ["Duševní onemocnění jsou krytá jen u III. stupně (čl. 22)."],
    },
    {
      typ: "pracovniNeschopnost",
      pojistnaUdalost: null,
      cekaciDoba: "3 měsíce (čl. 40).",
      vyplata: null,
      progrese: null,
      maximalniDobaPlneni: "365 dnů (čl. 41).",
      osvcBezNemocenske: null,
      omezeni: [],
    },
  ],
};

describe("nahrané pojistné podmínky", () => {
  it("určí druhy pojištění sjednané ve smlouvě", () => {
    expect(typySmlouvy(DEMO_CONTRACT)).toEqual([
      "invalidita",
      "zavaznaOnemocneni",
      "pracovniNeschopnost",
      "trvaleNasledkyUrazu",
      "denniOdskodne",
    ]);
  });

  it("převede odpověď modelu na záznam, který umí report zobrazit", () => {
    const report = podminkyProSmlouvu(DEMO_CONTRACT, naZaznam(PODMINKY, DEMO_CONTRACT));
    expect(report.verze).toBe("VPP-2024");
    const invalidita = report.poznamky.find((p) => p.nadpis === "Invalidita")!;
    expect(invalidita.dobre).toEqual(["Kdy se plní: Rozhodnutí ČSSZ o přiznání invalidity (čl. 20)."]);
    expect(invalidita.pozor).toEqual(["Duševní onemocnění jsou krytá jen u III. stupně (čl. 22)."]);
    const pn = report.poznamky.find((p) => p.nadpis === "Pracovní neschopnost")!;
    expect(pn.dobre).toEqual(["Čekací doba: 3 měsíce (čl. 40).", "Nejdelší doba plnění: 365 dnů (čl. 41)."]);
    expect(report.poznamky.at(-1)!.pozor).toEqual(PODMINKY.obecne);
  });

  it("pozná, že uživatel nahrál smlouvu místo podmínek", () => {
    expect(vypadaJakoSmlouva("Pojistník: r. č. 865412/0123")).toBe(true);
    expect(vypadaJakoSmlouva("Článek 12/2024 se použije obdobně. Tel. 241 114 114.")).toBe(false);
  });
});
