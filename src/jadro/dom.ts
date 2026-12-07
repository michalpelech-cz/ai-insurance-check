import arrowRight from "lucide-static/icons/arrow-right.svg?raw";
import check from "lucide-static/icons/check.svg?raw";
import chevronDown from "lucide-static/icons/chevron-down.svg?raw";
import chevronUp from "lucide-static/icons/chevron-up.svg?raw";
import circleAlert from "lucide-static/icons/circle-alert.svg?raw";
import circleCheck from "lucide-static/icons/circle-check.svg?raw";
import download from "lucide-static/icons/download.svg?raw";
import lightbulb from "lucide-static/icons/lightbulb.svg?raw";
import pencil from "lucide-static/icons/pencil.svg?raw";
import rotateCcw from "lucide-static/icons/rotate-ccw.svg?raw";
import search from "lucide-static/icons/search.svg?raw";
import shield from "lucide-static/icons/shield.svg?raw";

const IKONY = {
  "arrow-right": arrowRight,
  check,
  "chevron-down": chevronDown,
  "chevron-up": chevronUp,
  "circle-alert": circleAlert,
  "circle-check": circleCheck,
  download,
  lightbulb,
  pencil,
  "rotate-ccw": rotateCcw,
  search,
  shield,
} as const;

/** Ikona Lucide jako vložené SVG; barvu přebírá z okolního textu. */
export function ikona(nazev: keyof typeof IKONY, velikost = 16, trida = ""): string {
  return IKONY[nazev]
    .replace(/<!--[\s\S]*?-->\s*/, "")
    .replace(/\s*class="[^"]*"/, "")
    .replace('width="24"', `width="${velikost}"`)
    .replace('height="24"', `height="${velikost}"`)
    .replace("<svg", `<svg class="ik${trida ? ` ${trida}` : ""}" aria-hidden="true"`);
}

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Částka s pevnými mezerami, aby se nezalomila uprostřed. */
export const kc = (x: number, jednotka = "Kč") =>
  `${Math.round(x).toLocaleString("cs-CZ").replace(/\s/g, " ")} ${jednotka}`;

/** Pevné mezery za jednopísmennými předložkami a v částkách v běžném textu. */
export const mezery = (text: string) =>
  text
    .replace(/(^|[\s(„])([ksvzouaiKSVZOUAI]) (?=\S)/g, "$1$2 ")
    .replace(/(\d) (?=\d{3}(?!\d))/g, "$1 ")
    .replace(/(\d) (?=(Kč|let|%)(?![\p{L}]))/gu, "$1 ");

/** Text pro vložení do HTML: ošetřený a s pevnými mezerami. */
export const t = (s: unknown) => esc(mezery(String(s ?? "")));

/** Číslo z textového pole; mezery v tisících se ignorují. Prázdné pole je null, nesmysl NaN. */
export function cislo(hodnota: string): number | null {
  const cista = hodnota.replace(/[\s ]/g, "").replace(",", ".");
  if (cista === "") return null;
  return /^\d+(\.\d+)?$/.test(cista) ? Number(cista) : NaN;
}

export const tisice = (x: number | null | undefined) =>
  x === null || x === undefined ? "" : Math.round(x).toLocaleString("cs-CZ").replace(/\s/g, " ");

/** Uloží text do souboru v počítači uživatele; jen pro vývoj a testování modelů. */
export function stahni(nazev: string, obsah: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([obsah], { type: "text/plain;charset=utf-8" }));
  a.download = nazev;
  a.click();
  URL.revokeObjectURL(a.href);
}
