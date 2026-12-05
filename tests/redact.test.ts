import { describe, expect, it } from "vitest";
import { redact, vekZRodnehoCisla } from "../src/redact";

const SMLOUVA = `POJISTNÁ SMLOUVA Rizikové životní pojištění
Číslo pojistné smlouvy 1234567890
Titul, jméno, příjmení, titul za jménem:    Jan Vzorový
Rodné číslo:    850312/1234
Adresa bydliště:    Dlouhá 12, 110 00 Praha
Telefon:    +420 601 234 567
E-mail:    jan.vzorovy@example.com
Jaké je Vaše povolání?    účetní
ID2C Doplňkové pojištění invalidity II. a III. stupně    500 000    31. 7. 2053    70
Pojištěný č. 2
Titul, jméno, příjmení, titul za jménem:    Eva Vzorová
Rodné číslo:    906217/5177
DDZ1 Doplňkové pojištění závažných onemocnění    1 000 000    31. 3. 2050    25
Platba na účet 246000/5500, kontakt jan.vzorovy@example.com
Obmyšlené osoby pro pojištění
Jan Vzorový    100
Prohlášení pojistníka/pojištěného
Potvrzuji, že mi byly poskytnuty informace.`;

describe("redact", () => {
  const { text, odstraneno } = redact(SMLOUVA, new Date(2026, 11, 5));

  it("odstraní identifikační údaje", () => {
    for (const citlive of ["Vzorov", "Jan", "Eva", "850312", "906217", "Dlouhá", "601 234", "example.com", "1234567890", "246000"]) {
      expect(text).not.toContain(citlive);
    }
    expect(odstraneno["rodná čísla"]).toBe(2);
  });

  it("zachová pojištění, částky a ceny", () => {
    expect(text).toContain("ID2C Doplňkové pojištění invalidity II. a III. stupně");
    expect(text).toContain("500 000");
    expect(text).toContain("1 000 000");
    expect(text).toContain("účetní");
  });

  it("nahradí rodné číslo věkem a pohlavím", () => {
    expect(text).toContain("[Osoba: muž, věk 41 let]");
    expect(text).toContain("[Osoba: žena, věk 35 let]");
  });

  it("odřízne obmyšlené osoby a prohlášení", () => {
    expect(text).not.toContain("Obmyšlené");
    expect(text).not.toContain("Potvrzuji");
  });
});

describe("vekZRodnehoCisla", () => {
  const dnes = new Date(2026, 11, 5);
  it("rozliší století podle délky koncovky a roku", () => {
    expect(vekZRodnehoCisla(24, 4, 15, 4, dnes)).toEqual({ vek: 2, pohlavi: "muž" });
    expect(vekZRodnehoCisla(88, 8, 6, 4, dnes)).toEqual({ vek: 38, pohlavi: "muž" });
    expect(vekZRodnehoCisla(50, 55, 1, 3, dnes)).toEqual({ vek: 76, pohlavi: "žena" });
  });
  it("odmítne nesmyslné datum", () => {
    expect(vekZRodnehoCisla(88, 13, 6, 4, dnes)).toBeNull();
  });
});
