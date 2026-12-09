/**
 * Vygeneruje sdílecí obrázky článků (1200 × 630 px) podle návrhu „OG článek – šablona“
 * do public/og/pruvodce/. Spouští se ručně po přidání článku nebo změně jeho nadpisu či štítku:
 *   npm run og
 * Obrázky jsou v repozitáři, při sestavení webu se negenerují (na hostingu není prohlížeč).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { nactiClanky } from "./clanky";
import { esc } from "./clanky/markdown";
import { otiskObrazku } from "./clanky/og";

const SLOZKA = "public/og/pruvodce";
const pismo = (soubor: string) => readFileSync(`node_modules/@fontsource-variable/geist/files/${soubor}`).toString("base64");

/** Jednopísmenné předložky nesmí zůstat na konci řádku. */
const pevneMezery = (text: string) => text.replace(/(^|[\s(„])([ksvzouaiKSVZOUAI]) (?=\S)/g, "$1$2 ");

const sablona = (stitek: string, nadpis: string) => `<!doctype html>
<html lang="cs"><head><meta charset="utf-8" /><style>
@font-face { font-family: Geist; font-weight: 100 900; src: url(data:font/woff2;base64,${pismo("geist-latin-wght-normal.woff2")}) format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122; }
@font-face { font-family: Geist; font-weight: 100 900; src: url(data:font/woff2;base64,${pismo("geist-latin-ext-wght-normal.woff2")}) format("woff2"); unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; position: relative; background: #0d3b2c; font-family: Geist, sans-serif; line-height: 1.2; display: flex; flex-direction: column; padding: 56px 72px; }
.zare { position: absolute; left: 780px; top: -300px; width: 720px; height: 720px; border-radius: 50%; background: radial-gradient(closest-side, #c8f06e1f, #c8f06e00); }
.lista { display: flex; justify-content: space-between; align-items: center; position: relative; }
.logo { display: flex; align-items: center; gap: 12px; font-size: 28px; font-weight: 600; letter-spacing: -0.8px; color: #fff; }
.logo b { font-weight: 700; color: #c8f06e; }
.znak { width: 36px; height: 36px; border-radius: 50%; background: #c8f06e2e; display: grid; place-items: center; }
.znak i { width: 16px; height: 16px; border-radius: 50%; background: #c8f06e; box-shadow: 0 0 10px #c8f06eb3; }
.sekce { font-size: 20px; font-weight: 500; color: #bfd8cb; }
.mezera { flex: 1; }
.blok { display: flex; flex-direction: column; align-items: flex-start; gap: 22px; position: relative; }
.stitek { background: #c8f06e; border-radius: 999px; padding: 8px 16px; font-size: 20px; font-weight: 600; color: #0d3b2c; }
h1 { max-width: 1000px; font-size: 62px; font-weight: 600; letter-spacing: -2px; line-height: 1.08; color: #fff; }
h1.mensi { font-size: 54px; }
.pata { margin-top: 36px; border-top: 1px solid #2a5a48; padding-top: 20px; display: flex; justify-content: space-between; align-items: center; font-size: 20px; color: #bfd8cb; }
.pata b { font-weight: 600; color: #c8f06e; }
</style></head><body>
<div class="zare"></div>
<div class="lista"><div class="logo"><span class="znak"><i></i></span><span><b>fin</b>kontrolka</span></div><span class="sekce">Průvodce životním pojištěním</span></div>
<div class="mezera"></div>
<div class="blok"><span class="stitek">${esc(stitek)}</span><h1>${esc(pevneMezery(nadpis))}</h1></div>
<div class="pata"><span>Posviťte si na své finance</span><b>finkontrolka.cz</b></div>
</body></html>`;

const clanky = nactiClanky();
mkdirSync(SLOZKA, { recursive: true });
const prohlizec = await chromium.launch();
const stranka = await prohlizec.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const c of clanky) {
  await stranka.setContent(sablona(c.karta.stitek, c.h1));
  await stranka.evaluate(async () => {
    await document.fonts.ready;
    // Nadpis delší než tři řádky dostane menší písmo; nikdy se neořezává.
    const nadpis = document.querySelector("h1")!;
    if (nadpis.getBoundingClientRect().height > 62 * 1.08 * 3 + 2) nadpis.classList.add("mensi");
  });
  await stranka.screenshot({ path: `${SLOZKA}/${c.slug}.png` });
  console.log(`${SLOZKA}/${c.slug}.png`);
}
await prohlizec.close();
writeFileSync("scripts/clanky/og.json", `${JSON.stringify(Object.fromEntries(clanky.map((c) => [c.slug, otiskObrazku(c)])), null, 2)}\n`);
