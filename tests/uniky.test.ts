import { describe, expect, it } from "vitest";
import {
  bezpecnyPopisek,
  hlaseniOSkryti,
  HlaseniSchema,
  podezrelaMista,
  pojistovnaZTextu,
  popisekPred,
  tvar,
  tvarRadku,
} from "../src/jadro/uniky";

const najdi = (text: string) => {
  const radky = text.split("\n");
  return podezrelaMista(text).map((m) => [m.typ, radky[m.radek].slice(m.od, m.od + m.delka)]);
};

describe("tvar údaje místo údaje", () => {
  it("písmena a číslice nahradí zástupnými znaky", () => {
    expect(tvar("Jana Nováková")).toBe("Aaaa Aaaaaaaa");
    expect(tvar("855512/1234")).toBe("999999/9999");
    expect(tvar("jana.novakova@email.cz")).toBe("aaaa.aaaaaaaa@aaaaa.aa");
  });

  it("v řádku nechá čitelné jen značky po anonymizaci", () => {
    const r = tvarRadku("[OSOBA 1], zastoupená: Petr Dvořák, tel. 777123456", "Petr Dvořák");
    expect(r).toBe("[OSOBA 1], aaaaaaaaaa: ⟦Aaaa Aaaaaa⟧, aaa. 999999999");
  });

  it("popisek vrátí jen tehdy, když nevypadá jako jméno", () => {
    expect(popisekPred("Zákonný zástupce: Jana Nováková", "Jana Nováková")).toBe("Zákonný zástupce");
    expect(popisekPred("Pojištěný č. 2: Jana Nováková", "Jana Nováková")).toBe("Pojištěný č. 9");
    expect(popisekPred("Karel Novák, bytem: Dlouhá 5", "Dlouhá 5")).toBe("bytem");
    expect(bezpecnyPopisek("Karel Novák")).toBeNull();
    expect(bezpecnyPopisek("karel@email.cz")).toBeNull();
  });

  it("hlášení o skrytém údaji neobsahuje údaj ani jeho okolí", () => {
    const text = "Generali Česká pojišťovna a.s.\nZákonný zástupce: Jana Nováková, Dlouhá 12, Brno\nPojistné: 1 250 Kč";
    const h = hlaseniOSkryti(text, "Jana Nováková", "jmeno");
    expect(HlaseniSchema.safeParse(h).success).toBe(true);
    expect(h).toMatchObject({ tvar: "Aaaa Aaaaaaaa", popisek: "Zákonný zástupce", vyskytu: 1, pojistovna: "Generali Česká pojišťovna" });
    const json = JSON.stringify(h);
    for (const slovo of ["Jana", "Nováková", "Dlouhá", "Brno"]) expect(json).not.toContain(slovo);
  });

  it("hlášení jiného problému nese jen zvolenou možnost", () => {
    expect(HlaseniSchema.safeParse({ zdroj: "hlaseni", problem: "necitelny_text", pojistovna: null }).success).toBe(true);
    expect(HlaseniSchema.safeParse({ zdroj: "hlaseni", problem: "cokoli", pojistovna: null }).success).toBe(false);
  });

  it("pozná pojišťovnu z hlavičky", () => {
    expect(pojistovnaZTextu("Kooperativa pojišťovna, a.s., Vienna Insurance Group")).toBe("Kooperativa");
    expect(pojistovnaZTextu("Smlouva o něčem jiném")).toBeNull();
  });
});

describe("pojistka před odesláním", () => {
  it("najde zbylé údaje", () => {
    expect(najdi("Rodné číslo: 855512/1234")).toEqual([["rodne_cislo", "855512/1234"]]);
    expect(najdi("kontakt jana.novakova@email.cz")).toEqual([["email", "jana.novakova@email.cz"]]);
    expect(najdi("Mobil +420 777 123 456")).toEqual([["telefon", "+420 777 123 456"]]);
    expect(najdi("účet 123456789/0800")).toEqual([["ucet", "123456789/0800"]]);
    expect(najdi("nar. 12. 5. 1985")).toEqual([["datum_narozeni", "12. 5. 1985"]]);
    expect(najdi("Zákonný zástupce: Jana Nováková")).toEqual([["jmeno", "Jana Nováková"]]);
  });

  it("nechá být částky, značky a názvy produktů", () => {
    expect(najdi("Pojistná částka 100 000 000 Kč")).toEqual([]);
    expect(najdi("Pojistná částka 1 500 000 Kč, pojistné 1 250 Kč")).toEqual([]);
    expect(najdi("[OSOBA 1] [Osoba: muž, věk 38 let] [E-MAIL] [TELEFON]")).toEqual([]);
    expect(najdi("Produkt: Bel Mondo Plus")).toEqual([]);
    expect(najdi("Pojistitel: Generali Česká Pojišťovna")).toEqual([]);
    expect(najdi("Počátek pojištění: 1. 3. 2021")).toEqual([]);
  });
});
