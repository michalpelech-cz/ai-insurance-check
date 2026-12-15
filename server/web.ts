/**
 * Vydávání sestaveného webu (složka dist/) stejným serverem, aby na hostingu
 * stačila jedna služba. Při vývoji se nepoužívá; tam web vydává Vite.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";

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
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

/** Stránka smí načítat a kam posílat data jen z vlastní adresy; cizí skripty prohlížeč nespustí. */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Zjišťuje se jednou při startu; sestavený web se za běhu nemění. */
const JE_WEB = existsSync(join(KOREN, "index.html"));
export const maWeb = () => JE_WEB;

/** Obsah už vydaných souborů. Web má pár desítek malých souborů, z disku se tak každý čte jen jednou. */
const pamet = new Map<string, Buffer>();

export async function vydej(cesta: string, res: ServerResponse): Promise<void> {
  let rel: string;
  try {
    rel = decodeURIComponent(cesta.split("?")[0]);
  } catch {
    // Vadně zakódovaná adresa.
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8" }).end("Neplatná adresa.");
    return;
  }
  // Adresa s lomítkem na konci patří stránce bez něj; jedna stránka má mít jednu adresu.
  const bezLomitka = rel.replace(/\/+$/, "");
  const existuje =
    bezLomitka === "/kontrola" || existsSync(join(KOREN, `${bezLomitka}.html`)) || (bezLomitka.endsWith(".html") && existsSync(join(KOREN, bezLomitka)));
  if (rel.length > 1 && rel.endsWith("/") && /^\/[\w./-]+$/.test(bezLomitka) && !bezLomitka.includes("..") && existuje) {
    const dotaz = cesta.includes("?") ? cesta.slice(cesta.indexOf("?")) : "";
    res.writeHead(301, { location: bezLomitka + dotaz, "cache-control": "no-cache" }).end();
    return;
  }
  // Kroky kontroly jsou jedna stránka; adresu /kontrola obslouží index.html.
  if (rel === "/" || rel === "/kontrola") rel = "/index.html";
  // Články a jejich výpis mají adresy bez přípony.
  else if (!extname(rel) && rel.length > 1 && existsSync(join(KOREN, `${rel}.html`))) rel = `${rel}.html`;
  const soubor = normalize(join(KOREN, rel));
  if (!soubor.startsWith(KOREN + sep) || rel.includes("\0")) {
    res.writeHead(403).end();
    return;
  }
  try {
    const obsah = pamet.get(soubor) ?? (await readFile(soubor));
    pamet.set(soubor, obsah);
    res.writeHead(200, {
      "content-type": TYPY[extname(soubor)] ?? "application/octet-stream",
      "content-length": obsah.length,
      // Soubory v /assets mají otisk v názvu, mohou se držet v mezipaměti napořád.
      "cache-control": rel.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "x-frame-options": "DENY",
      "strict-transport-security": "max-age=31536000",
      "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
      ...(soubor.endsWith(".html") ? { "content-security-policy": CSP } : {}),
    });
    res.end(obsah);
  } catch {
    const nenalezeno = await readFile(join(KOREN, "404.html")).catch(() => null);
    if (!nenalezeno) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Stránka nenalezena.");
      return;
    }
    res.writeHead(404, { "content-type": TYPY[".html"], "cache-control": "no-cache", "x-content-type-options": "nosniff", "content-security-policy": CSP });
    res.end(nenalezeno);
  }
}
