import { readFileSync } from "node:fs";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument } from "pdf-lib";

/** Smyšlené osobní údaje ve zkušební smlouvě. Žádný z nich nesmí opustit prohlížeč. */
export const OSOBNI = {
  jmeno: "Vymyšlená",
  rodneCislo: "865412/0123",
  ulice: "Smyšlená 12",
  telefon: "601 234 567",
  email: "jana.vymyslena@example.com",
  cisloSmlouvy: "1234567890",
};
/** Jméno bez popisku, které automatika nepozná; uživatel ho skryje ručně. */
export const PORADCE = "Petr Vzorový";

const RADKY = [
  `Pojistná smlouva č. ${OSOBNI.cisloSmlouvy}`,
  "Generali Česká pojišťovna a.s.",
  `Pojistník: Jana ${OSOBNI.jmeno}, r. č. ${OSOBNI.rodneCislo}`,
  `Adresa: ${OSOBNI.ulice}, 110 00 Praha 1`,
  `Telefon: ${OSOBNI.telefon}, e-mail: ${OSOBNI.email}`,
  `Kontaktní osoba makléře: ${PORADCE}`,
  "Pojištění smrti – pevná pojistná částka 1 500 000 Kč",
  "Invalidita III. stupně 1 000 000 Kč",
  "Závažná onemocnění 200 000 Kč",
  "Počátek pojištění 12. 3. 2018, konec 12. 3. 2048",
  "Celkové měsíční pojistné 1 211 Kč",
];

/** PDF smlouvy se smyšlenými údaji; vzniká až při testu, v repozitáři žádná smlouva není. */
export async function zkusebniSmlouva(): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const pismo = await pdf.embedFont(readFileSync("src/jadro/pisma/Geist-Regular.ttf"));
  const strana = pdf.addPage([595, 842]);
  RADKY.forEach((radek, i) => {
    strana.drawText(radek, { x: 50, y: 780 - i * 22, size: 11, font: pismo });
  });
  return Buffer.from(await pdf.save());
}
