import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

interface Kus {
  x: number;
  y: number;
  sirka: number;
  text: string;
}

/** Vytáhne text z PDF po řádcích. Soubor neopouští prohlížeč. */
export async function extractText(data: ArrayBuffer): Promise<string> {
  const doc = await pdfjs.getDocument({ data }).promise;
  const stranky: string[] = [];
  for (let c = 1; c <= doc.numPages; c++) {
    const page = await doc.getPage(c);
    const obsah = await page.getTextContent();
    const kusy: Kus[] = [];
    for (const item of obsah.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      kusy.push({ x: item.transform[4], y: item.transform[5], sirka: item.width, text: item.str });
    }
    stranky.push(slozRadky(kusy));
  }
  return stranky.join("\n\n");
}

/** Seskupí kusy textu se stejnou výškou do řádků, aby tabulky zůstaly čitelné. */
export function slozRadky(kusy: Kus[]): string {
  const radky: Kus[][] = [];
  for (const k of [...kusy].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const posledni = radky[radky.length - 1];
    if (posledni && Math.abs(posledni[0].y - k.y) < 3) posledni.push(k);
    else radky.push([k]);
  }
  return radky
    .map((radek) => {
      radek.sort((a, b) => a.x - b.x);
      let out = "";
      let konecX = 0;
      for (const k of radek) {
        if (out) out += k.x - konecX > 12 ? "    " : k.x - konecX > 1 ? " " : "";
        out += k.text;
        konecX = k.x + k.sirka;
      }
      return out;
    })
    .join("\n");
}
