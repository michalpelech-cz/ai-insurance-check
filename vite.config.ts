/// <reference types="vitest/config" />
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { nactiClanky, vygenerujClanky } from "./scripts/clanky";
import { sekceNaHomepage } from "./scripts/clanky/stranky";

/** Stránky článků vznikají z docs/clanky při každém spuštění Vite, pro vývoj i pro sestavení. */
const STRANKY_CLANKU = vygenerujClanky();

/** Jednopísmenné předložky a částky nesmí zůstat na konci řádku. */
function pevneMezery(text: string): string {
  return text
    .replace(/(^|[\s(„])([ksvzouaiKSVZOUAI]) (?=\S)/g, "$1$2 ")
    .replace(/(\d) (?=\d{3}(?!\d))/g, "$1 ")
    .replace(/(\d) (?=(Kč|let|%|MB|mil\.|st\.)(?![\p{L}]))/gu, "$1 ");
}

/**
 * Úpravy statické homepage při sestavení: značky <i data-i="lock" data-s="14">
 * nahradí vloženým SVG ikon Lucide a do textů doplní pevné mezery.
 */
function statickaStranka(): Plugin {
  return {
    name: "staticka-stranka",
    // Při vývoji: adresy bez přípony (/pruvodce, /pruvodce/nazev-clanku) vedou na vygenerované stránky, jako na ostrém serveru.
    configureServer(server) {
      server.middlewares.use((req, _res, dalsi) => {
        const cesta = (req.url ?? "").split("?")[0].slice(1);
        if (STRANKY_CLANKU.includes(`${cesta}.html`)) req.url = `/${cesta}.html`;
        dalsi();
      });
    },
    transformIndexHtml(puvodni) {
      // Na homepage patří sekce se třemi články; značka v index.html říká kam.
      const html = puvodni.replace("<!-- clanky-na-homepage -->", () => sekceNaHomepage(nactiClanky()));
      const sIkonami = html.replace(
        /<i data-i="([a-z0-9-]+)"(?: data-s="(\d+)")?(?: class="([^"]*)")?><\/i>/g,
        (_, nazev: string, velikost = "16", trida = "") =>
          readFileSync(`node_modules/lucide-static/icons/${nazev}.svg`, "utf8")
            .replace(/<!--[\s\S]*?-->\s*/, "")
            .replace(/\s*class="[^"]*"/, "")
            .replace('width="24"', `width="${velikost}"`)
            .replace('height="24"', `height="${velikost}"`)
            .replace("<svg", `<svg class="ik${trida ? ` ${trida}` : ""}" aria-hidden="true"`)
            .replace(/\s*\n\s*/g, ""),
      );
      // Texty mezi značkami, mimo <script> a <style>.
      return sIkonami.replace(/(<(script|style)[\s\S]*?<\/\2>)|>([^<>]+)</g, (cele, blok: string | undefined, _z, text: string | undefined) =>
        blok ? cele : `>${pevneMezery(text!)}<`,
      );
    },
  };
}

export default defineConfig({
  plugins: [statickaStranka()],
  build: { rollupOptions: { input: ["index.html", "soukromi.html", "zdroje.html", ...STRANKY_CLANKU] } },
  server: {
    proxy: { "/api": "http://localhost:8787" },
  },
  // Průchod v prohlížeči (e2e/) spouští Playwright, ne vitest.
  test: { include: ["tests/**/*.test.ts"] },
});
