import type { Profile } from "./evaluate";
import type { Contract } from "./schema";

/** Smyšlená smlouva a domácnost pro vyzkoušení aplikace bez nahrání PDF. */
export const DEMO_CONTRACT: Contract = {
  pojistovna: "Ukázková pojišťovna",
  produkt: "Rizikové životní pojištění",
  typProduktu: "rizikove",
  pocatekPojisteni: null,
  konecPojisteni: "2054-12-31",
  pojistneMesicne: 2450,
  osoby: [
    {
      oznaceni: "Pojištěný 1",
      role: "dospely",
      vek: 36,
      pohlavi: "muz",
      pojisteni: [
        {
          kod: "S1",
          nazev: "Smrt s klesající pojistnou částkou",
          typ: "smrt",
          castka: 3_000_000,
          jednotka: "jednorazove",
          klesajici: true,
          rocniPokles: null,
          kryjeSmrt: true,
          invaliditaStupne: [],
          pojistneMesicne: 410,
          doba: "do 65 let",
        },
        {
          kod: "I3",
          nazev: "Invalidita III. stupně",
          typ: "invalidita",
          castka: 2_000_000,
          jednotka: "jednorazove",
          klesajici: true,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [3],
          pojistneMesicne: 220,
          doba: "do 65 let",
        },
        {
          kod: "I2",
          nazev: "Invalidita II. a III. stupně",
          typ: "invalidita",
          castka: 1_000_000,
          jednotka: "jednorazove",
          klesajici: true,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [2, 3],
          pojistneMesicne: 150,
          doba: "do 65 let",
        },
        {
          kod: "VO",
          nazev: "Závažná onemocnění",
          typ: "zavazna_onemocneni",
          castka: 300_000,
          jednotka: "jednorazove",
          klesajici: false,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [],
          pojistneMesicne: 270,
          doba: "do 65 let",
        },
        {
          kod: "TN",
          nazev: "Trvalé následky úrazu",
          typ: "trvale_nasledky",
          castka: 1_000_000,
          jednotka: "jednorazove",
          klesajici: false,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [],
          pojistneMesicne: 150,
          doba: "do 65 let",
        },
        {
          kod: "DO",
          nazev: "Denní odškodné za dobu léčení úrazu",
          typ: "denni_odskodne",
          castka: 300,
          jednotka: "denni",
          klesajici: false,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [],
          pojistneMesicne: 210,
          doba: "do 65 let",
        },
        {
          kod: "PN",
          nazev: "Pracovní neschopnost od 29. dne",
          typ: "pracovni_neschopnost",
          castka: 400,
          jednotka: "denni",
          klesajici: false,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [],
          pojistneMesicne: 310,
          doba: "do 65 let",
        },
      ],
    },
    {
      oznaceni: "Pojištěný 2",
      role: "dospely",
      vek: 34,
      pohlavi: "zena",
      pojisteni: [
        {
          kod: "S1",
          nazev: "Smrt",
          typ: "smrt",
          castka: 1_000_000,
          jednotka: "jednorazove",
          klesajici: false,
          rocniPokles: null,
          kryjeSmrt: true,
          invaliditaStupne: [],
          pojistneMesicne: 95,
          doba: "do 65 let",
        },
        {
          kod: "I3",
          nazev: "Invalidita III. stupně",
          typ: "invalidita",
          castka: 1_500_000,
          jednotka: "jednorazove",
          klesajici: true,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [3],
          pojistneMesicne: 160,
          doba: "do 65 let",
        },
        {
          kod: "VO",
          nazev: "Závažná onemocnění",
          typ: "zavazna_onemocneni",
          castka: 250_000,
          jednotka: "jednorazove",
          klesajici: false,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [],
          pojistneMesicne: 180,
          doba: "do 65 let",
        },
        {
          kod: "DO",
          nazev: "Denní odškodné za dobu léčení úrazu",
          typ: "denni_odskodne",
          castka: 200,
          jednotka: "denni",
          klesajici: false,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [],
          pojistneMesicne: 140,
          doba: "do 65 let",
        },
      ],
    },
    {
      oznaceni: "Pojištěný 3",
      role: "dite",
      vek: 3,
      pohlavi: "nezname",
      pojisteni: [
        {
          kod: "VO",
          nazev: "Závažná onemocnění pro děti",
          typ: "zavazna_onemocneni",
          castka: 1_000_000,
          jednotka: "jednorazove",
          klesajici: false,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [],
          pojistneMesicne: 25,
          doba: "do 65 let",
        },
        {
          kod: "TN",
          nazev: "Trvalé následky úrazu pro děti",
          typ: "trvale_nasledky",
          castka: 1_000_000,
          jednotka: "jednorazove",
          klesajici: false,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [],
          pojistneMesicne: 40,
          doba: "do 65 let",
        },
        {
          kod: "DO",
          nazev: "Denní odškodné pro děti",
          typ: "denni_odskodne",
          castka: 300,
          jednotka: "denni",
          klesajici: false,
          rocniPokles: null,
          kryjeSmrt: false,
          invaliditaStupne: [],
          pojistneMesicne: 90,
          doba: "do 65 let",
        },
      ],
    },
  ],
};

export const DEMO_PROFILE: Profile = {
  dospeli: [
    { prijem: 60_000, status: "osvc", nemocenske: false, vymerovaciZaklad: null },
    { prijem: 22_000, status: "rodicovska", nemocenske: false, vymerovaciZaklad: null },
  ],
  vydaje: 48_000,
  splatky: 16_000,
  dluhy: 2_600_000,
  rezervy: 300_000,
  vekNejmladsihoDitete: 3,
};

/** Smyšlené osobní údaje k ukázkové smlouvě; ukazují, co aplikace před odesláním odstraní. Rok narození se dopočítá z věku. */
function ukazkoveOsoby(letos: number): string[] {
  const rr = (vek: number | null) => String((letos - (vek ?? 0)) % 100).padStart(2, "0");
  const [prvni, druha, dite] = DEMO_CONTRACT.osoby;
  return [
    `Pojistník a pojištěný 1: Jan Vzorový, rodné číslo ${rr(prvni.vek)}0101/1234`,
    `Pojištěný 2: Jana Vzorová, rodné číslo ${rr(druha.vek)}5202/4321`,
    `Pojištěný 3: Eliška Vzorová, rodné číslo ${rr(dite.vek)}5102/5678`,
  ];
}

/** Text ukázkové smlouvy, jak by ho aplikace přečetla z PDF. Krytí se berou z ukázkové smlouvy, aby obojí sedělo. */
export function ukazkovyText(dnes: Date = new Date()): string {
  const osoby = ukazkoveOsoby(dnes.getFullYear());
  const kc = (n: number) => `${n.toLocaleString("cs-CZ").replace(/ /g, " ")} Kč`;
  const radky = [
    "Pojistná smlouva č. 1234567890",
    `Pojistitel: ${DEMO_CONTRACT.pojistovna}, a.s.`,
    `Produkt: ${DEMO_CONTRACT.produkt}`,
    "Adresa: Dlouhá 12, 110 00 Praha 1",
    "Telefon: 601 234 567, e-mail: jan.vzorovy@example.com",
    "Konec pojištění: 31. 12. 2054",
    `Celkové měsíční pojistné: ${kc(DEMO_CONTRACT.pojistneMesicne ?? 0)}`,
  ];
  DEMO_CONTRACT.osoby.forEach((osoba, i) => {
    radky.push("", osoby[i] ?? osoba.oznaceni);
    for (const p of osoba.pojisteni) {
      const castka = p.jednotka === "denni" ? `${kc(p.castka ?? 0)} denně` : kc(p.castka ?? 0);
      radky.push(
        `${p.kod} ${p.nazev}${p.klesajici ? " (klesající pojistná částka)" : ""}: ${castka}, pojistné ${kc(p.pojistneMesicne ?? 0)} měsíčně, ${p.doba}`,
      );
    }
  });
  return radky.join("\n");
}
