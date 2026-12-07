import { describe, expect, it } from "vitest";
import { redact, vekZRodnehoCisla } from "../src/jadro/redact";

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

const PORTAL = `Základní informace o pojistné smlouvě
Název produktu                    Riziková varianta
Číslo pojistné smlouvy            49000111
Jméno pojistníka                  Petr Zkušební
Datum narození pojistníka         06.08.1988
1. pojištěná osoba                Petr Zkušební
Datum narození 1. pojištěné osoby 06.08.1988
2. pojištěná osoba                Jana Zkušební
Datum narození 2. pojištěné osoby 17.12.1990
Jméno servisujícího poradce       PORADCI Group a.s.
Ulice                             Krátká 5
Město                             Kolín
PSČ                               280 02
E-mailová adresa                  petr@example.com
Telefonní číslo                   +420601234567
Pojištěná osoba   Název připojištění            Pojistná částka Kč   Stav
Petr Zkušební     Invalidita 1+2+3              766 669              Aktivní
Jana Zkušební     Závažná onemocnění            230 000              Aktivní
Oprávněné/Obmyšlené osoby prvního pojištěného
Jméno             Datum narození /IČ            Podíl % plnění
PARTNER                                         100.00`;

describe("redact – výpis z klientského portálu bez rodných čísel", () => {
  const { text } = redact(PORTAL, new Date(2026, 11, 5));

  it("odstraní jména, adresu a kontakty i bez dvojteček v popiscích", () => {
    for (const citlive of ["Petr", "Jana", "Zkušební", "Krátká", "Kolín", "280 02", "example.com", "601234567", "49000111", "PORADCI", "1988", "1990"]) {
      expect(text).not.toContain(citlive);
    }
  });

  it("rozliší osoby značkami a zachová jejich pojištění", () => {
    expect(text).toContain("1. pojištěná osoba  [OSOBA 1]");
    expect(text).toContain("2. pojištěná osoba  [OSOBA 2]");
    expect(text).toMatch(/\[OSOBA 1\]\s+Invalidita 1\+2\+3\s+766 669/);
    expect(text).toMatch(/\[OSOBA 2\]\s+Závažná onemocnění\s+230 000/);
  });

  it("vezme věk z data narození", () => {
    expect(text).toContain("[Osoba (1. pojištěné osoby): věk 38 let]");
    expect(text).toContain("[Osoba (2. pojištěné osoby): věk 35 let]");
  });

  it("nepovažuje hlavičku tabulky za jméno", () => {
    expect(text).toContain("Název připojištění");
    expect(text).toContain("Název produktu");
  });
});

describe("rok narození", () => {
  it("nahradí rok narození dnešním věkem a zbytek řádku nechá", () => {
    const { text, odstraneno } = redact(
      "Hlavní pojištěný\nPojištěná osoba:  Žena  Rok narození: 1982  Riziková skupina:  1\nNabídka ze dne: 12.3.2011",
      new Date(2026, 11, 6),
    );
    expect(text).toContain("Pojištěná osoba:  Žena  věk 44 let  Riziková skupina:  1");
    expect(text).not.toContain("1982");
    expect(odstraneno["data narození"]).toBe(1);
  });
});

describe("data narození mimo hlavičku", () => {
  const dnes = new Date(2026, 11, 6);
  const vstup = [
    "Jméno a příjmení  Jan Novák",
    "Rodné číslo  800201/1234",
    "Jméno a příjmení  Eva Nováková",
    "Datum narození  5. 3. 2015",
    "platnost 6. 9. 2017 - 6. 9. 2027",
    "Oprávněná osoba  Jan Novák (1. 2. 1980)",
    "Oprávněná osoba  Eva Nováková (5. 3. 2015)",
    "Podpis (Jan Novák, 01.02.1980)",
    "Dětem narozeným po 1. 2. 1980 se nic nemění. Počátek pojištění je 1. 6. 2025.",
  ].join("\n");
  const { text } = redact(vstup, dnes);

  it("odstraní datum narození u jména i tam, kde stojí samostatně", () => {
    expect(text).not.toMatch(/1\. ?2\. ?1980|01\.02\.1980|5\. ?3\. ?2015/);
    expect(text).toContain("Oprávněná osoba  [OSOBA 1]");
    expect(text).toContain("Oprávněná osoba  [OSOBA 2]");
  });

  it("jiná data a platnost dokladu", () => {
    expect(text).toContain("1. 6. 2025");
    expect(text).not.toContain("platnost");
  });
});


describe("jména za popiskem role", () => {
  const text = [
    "POJISTNÁ SMLOUVA",
    "Pojistník: Jana Nováková, nar. 12. 4. 1986, r. č. 865412/0123",
    "Pojištěný č. 1: Jana Nováková   Vstupní věk: 38 let",
    "Pojištěný 2: Ing. Petr Svoboda",
    "Pojištění pro případ smrti    2 016 669 Kč",
    "Invalidita III. stupně    766 669 Kč",
    "Kontaktní osoba pro Novákovou je uvedena výše.",
    "Oprávněná osoba: Marie Nováková",
  ].join("\n");
  const { text: out } = redact(text, new Date(2026, 11, 7));

  it("nahradí jména značkami a nenechá je nikde v textu", () => {
    expect(out).not.toMatch(/Nováková|Novákovou|Jana|Svoboda|Petr|Marie/);
    expect(out).toContain("Pojištěný č. 1: [OSOBA 1]");
    expect(out).toContain("Pojištěný 2: Ing. [OSOBA 2]");
  });
  it("z řádku s rodným číslem nechá jen věk a pohlaví", () => {
    expect(out).toContain("[Osoba: žena, věk 40 let]");
    expect(out).not.toMatch(/865412|1986/);
  });
  it("ponechá údaje o pojištění", () => {
    expect(out).toContain("2 016 669 Kč");
  });
});
