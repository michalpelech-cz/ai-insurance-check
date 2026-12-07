/**
 * Vydávání sestaveného webu (složka dist/) stejným serverem, aby na hostingu
 * stačila jedna služba. Při vývoji se nepoužívá; tam web vydává Vite.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const KOREN = resolve("dist");
const TYPY: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

export const maWeb = () => existsSync(join(KOREN, "index.html"));

export async function vydej(cesta: string, res: ServerResponse): Promise<void> {
  let rel = decodeURIComponent(cesta.split("?")[0]);
  // Kroky kontroly jsou jedna stránka; adresu /kontrola obslouží index.html.
  if (rel === "/" || rel === "/kontrola") rel = "/index.html";
  const soubor = normalize(join(KOREN, rel));
  if (!soubor.startsWith(KOREN)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const obsah = await readFile(soubor);
    res.writeHead(200, {
      "content-type": TYPY[extname(soubor)] ?? "application/octet-stream",
      // Soubory v /assets mají otisk v názvu, mohou se držet v mezipaměti napořád.
      "cache-control": rel.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "x-frame-options": "DENY",
    });
    res.end(obsah);
  } catch {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Stránka nenalezena.");
  }
}
