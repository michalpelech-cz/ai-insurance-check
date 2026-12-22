/**
 * Statické stránky článků: detail článku a výpis. Vzhled podle návrhu
 * (design/kontrola-pojisteni.pen, „Články – výpis“ a „Článek – detail“).
 * Ikony <i data-i> a pevné mezery doplní při sestavení Vite stejně jako na homepage.
 */
import type { Cast, Clanek, Vyzva } from "./clanek";
import { KALKULACKA_DODANENI, ZNACKA_KALKULACKY } from "./kalkulacka";
import { type Blok, esc, holyText, kotva, radek } from "./markdown";
import { NA_UVODU, type Nastaveni } from "./nastaveni";
import { seSchematy } from "./schemata";

const WEB = "https://finkontrolka.cz";
export type Polozka = Clanek & Nastaveni;

const LOGO = `<span class="logo-mark"><span class="logo-light"></span></span><span class="logo-word"><b>fin</b>kontrolka</span>`;

function hlava(v: { title: string; popis: string; adresa: string; typ: "website" | "article"; data: object; obrazek?: string; obrazekAlt?: string }): string {
  const url = `${WEB}${v.adresa}`;
  const obrazek = `${WEB}${v.obrazek ?? "/og-image.png?v=3"}`;
  return `<!doctype html>
<html lang="cs">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(v.title)}</title>
    <meta name="description" content="${esc(v.popis)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="${v.typ}" />
    <meta property="og:site_name" content="Finkontrolka" />
    <meta property="og:locale" content="cs_CZ" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(v.title)}" />
    <meta property="og:description" content="${esc(v.popis)}" />
    <meta property="og:image" content="${obrazek}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(v.obrazekAlt ?? v.title)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="${obrazek}" />
    <link rel="icon" href="/favicon.ico" sizes="32x32" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <meta name="theme-color" content="#0d3b2c" />
    <link rel="stylesheet" href="/src/style.css" />
    <script type="application/ld+json">${JSON.stringify(v.data).replace(/</g, "\\u003c")}</script>
  </head>
  <body>
    <header class="nav wrap">
      <a class="logo" href="/" aria-label="Finkontrolka">${LOGO}</a>
      <nav class="nav-links" aria-label="Hlavní">
        <a href="/#jak-to-funguje">Jak to funguje</a>
        <a href="/pruvodce">Průvodce</a>
        <a href="/#caste-otazky">Časté otázky</a>
        <span class="privacy-pill"><i data-i="lock-open" data-s="14"></i>Zdarma · bez registrace</span>
      </nav>
    </header>
`;
}

const PATA = `
    <footer class="footer wrap">
      <div class="footer-top">
        <div class="footer-brand">
          <span class="logo">${LOGO}</span>
          <p class="footer-slogan">Posviťte si na své finance.</p>
          <p class="footer-privacy"><i data-i="lock" data-s="14"></i>Smlouvu ani přesné odpovědi neukládáme. Do statistik jde jen hrubý anonymní souhrn, který můžete vypnout.</p>
        </div>
        <address class="operator">
          <span class="op-label">Provozovatel</span>
          <span class="op-name">SuperWP, s.r.o.</span>
          <span>IČ: 19382987 · DIČ: CZ19382987</span>
          <a href="mailto:hello@finkontrolka.cz">hello@finkontrolka.cz</a>
        </address>
      </div>
      <div class="footer-bottom">
        <span>Orientační hodnocení, nenahrazuje finanční poradenství.</span>
        <span><a href="/pruvodce">Průvodce</a> · <a href="/zdroje.html">Zdroje a metodika</a> · <a href="/soukromi.html">Soukromí a podmínky</a> · © 2026 SuperWP, s.r.o.</span>
      </div>
    </footer>
    <script type="module" src="/src/clanky.ts"></script>
  </body>
</html>
`;

const ZAVER = `
      <section class="final-cta wrap">
        <div class="cta-copy">
          <h2>Máte smlouvu po ruce?</h2>
          <p>Zabere to pár minut. Zdarma a bez registrace.</p>
        </div>
        <a class="cta-button" href="/#nahrat">Nahrát smlouvu<i data-i="arrow-up-right" data-s="18"></i></a>
      </section>`;

const ORGANIZACE = {
  "@type": "Organization",
  "@id": `${WEB}/#organizace`,
  name: "Finkontrolka",
  legalName: "SuperWP, s.r.o.",
  url: `${WEB}/`,
  logo: { "@type": "ImageObject", url: `${WEB}/icon-512.png` },
};

/** Články jsou pod rozcestníkem /pruvodce. */
export const adresaClanku = (slug: string) => `/pruvodce/${slug}`;

/** Sdílecí obrázek článku; vzniká příkazem npm run og. */
export const obrazekClanku = (slug: string) => `/og/pruvodce/${slug}.png`;

const drobecky = (polozky: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: polozky.map(([name, adresa], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${WEB}${adresa}` })),
});

/** Adresa na vlastním webu bez domény, aby odkaz fungoval i při vývoji. */
const mistni = (adresa: string) => (adresa.startsWith(WEB) ? adresa.slice(WEB.length) || "/" : adresa);

function blok(b: Blok): string {
  switch (b.typ) {
    case "nadpis":
      return b.uroven === 2 ? `<h2 id="${kotva(b.text)}">${radek(b.text)}</h2>` : `<h3>${radek(b.text)}</h3>`;
    case "odstavec":
      return b.text.trim() === ZNACKA_KALKULACKY ? KALKULACKA_DODANENI : `<p>${radek(b.text)}</p>`;
    case "seznam": {
      const znacka = b.cislovany ? "ol" : "ul";
      return `<${znacka}>${b.polozky.map((p) => `<li>${radek(p)}</li>`).join("")}</${znacka}>`;
    }
    case "citace":
      return `<blockquote><p>${radek(b.text)}</p></blockquote>`;
    case "tabulka":
      return `<div class="art-table"><table><thead><tr>${b.hlavicka.map((h) => `<th scope="col">${radek(h)}</th>`).join("")}</tr></thead><tbody>${b.radky
        .map((r) => `<tr>${r.map((c) => `<td>${radek(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>`;
    case "cara":
      return "";
  }
}

const vyzva = (v: Vyzva) => `<aside class="art-cta">
            <i data-i="${v.adresa.includes("#kalkulacka") ? "calculator" : "file-search"}" data-s="24"></i>
            <div class="art-cta-copy"><b>${esc(v.nadpis)}</b><span>${esc(v.text)}</span></div>
            <a class="art-cta-btn" href="${esc(mistni(v.adresa))}">${esc(v.tlacitko)}</a>
          </aside>`;

function otazky(c: Clanek): string {
  return `<section class="art-faq" aria-labelledby="caste-otazky">
            <h2 id="caste-otazky">Časté otázky</h2>
            ${c.otazky
              .map(
                (o, i) => `<details${i === 0 ? " open" : ""}>
              <summary><h3>${radek(o.otazka)}</h3><i data-i="plus" data-s="18" class="plus"></i><i data-i="minus" data-s="18" class="minus"></i></summary>
              ${o.odpoved.map(blok).join("")}
            </details>`,
              )
              .join("\n            ")}
          </section>`;
}

const cast = (c: Clanek) => (b: Cast) => (b.typ === "vyzva" ? vyzva(b.vyzva) : b.typ === "otazky" ? otazky(c) : blok(b));

const dalsiRadek = (p: Polozka) => `<a class="art-rel-row" href="${adresaClanku(p.slug)}">
          <span class="art-cat">${esc(p.kategorie)}</span>
          <span class="art-rel-title">${esc(p.h1)}</span>
          <span class="art-rel-time">${p.minut} min</span>
          <i data-i="arrow-up-right" data-s="20"></i>
        </a>`;

export function strankaClanku(c: Polozka, ostatni: Polozka[]): string {
  const adresa = adresaClanku(c.slug);
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${WEB}${adresa}#article`,
        headline: c.h1,
        description: c.popis,
        inLanguage: "cs",
        datePublished: c.vydano ?? c.datumIso,
        dateModified: c.datumIso,
        author: { "@type": "Organization", name: "Finkontrolka.cz", url: `${WEB}/` },
        publisher: ORGANIZACE,
        image: `${WEB}${obrazekClanku(c.slug)}`,
        mainEntityOfPage: `${WEB}${adresa}`,
        articleSection: c.kategorie,
      },
      drobecky([
        ["Finkontrolka", "/"],
        ["Průvodce", "/pruvodce"],
        [c.h1, adresa],
      ]),
      ...(c.otazky.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: c.otazky.map((o) => ({
                "@type": "Question",
                name: holyText(o.otazka),
                acceptedAnswer: {
                  "@type": "Answer",
                  text: o.odpoved
                    .map((b) => (b.typ === "odstavec" ? holyText(b.text) : ""))
                    .join(" ")
                    .trim(),
                },
              })),
            },
          ]
        : []),
    ],
  };
  const obsah = (trida: string) =>
    c.obsah
      .map((o, i) => `<a class="${trida}${i === 0 && trida === "art-toc-item" ? " active" : ""}" href="#${o.kotva}">${esc(holyText(o.text))}</a>`)
      .join("");

  const stranka = `${hlava({ title: c.title, popis: c.popis, adresa, typ: "article", data, obrazek: obrazekClanku(c.slug), obrazekAlt: c.h1 })}
    <main>
      <article>
        <header class="art-head wrap">
          <nav class="art-crumbs" aria-label="Drobečková navigace"><a class="art-crumb-back" href="/pruvodce"><i data-i="chevron-left" data-s="14"></i>Průvodce</a><i data-i="chevron-right" data-s="14"></i><span class="art-crumb-cat">${esc(c.kategorie)}</span><i data-i="chevron-right" data-s="14"></i><span aria-current="page">${esc(c.h1)}</span></nav>
          <h1>${radek(c.h1)}</h1>
          <p class="art-meta">Aktualizováno <time datetime="${c.datumIso}">${esc(c.datum)}</time> · ${c.minut} min čtení</p>
        </header>
        <div class="art-cols wrap">
          <div class="art-body">
            <details class="art-toc-m">
              <summary>V článku<i data-i="chevron-down" data-s="16"></i></summary>
              <nav aria-label="Obsah článku">${obsah("art-toc-m-item")}</nav>
            </details>
            <p class="art-lead">${radek(c.perex)}</p>
            ${
              c.zkratka.length
                ? `<section class="art-key" aria-labelledby="ve-zkratce"><h2 id="ve-zkratce">Ve zkratce</h2><ul>${c.zkratka.map((v) => `<li>${radek(v)}</li>`).join("")}</ul></section>`
                : ""
            }
            ${seSchematy(c.slug, c.telo, cast(c)).join("\n            ")}
            ${
              c.zdroje.length
                ? `<section class="art-sources" aria-labelledby="zdroje"><h2 id="zdroje">Zdroje</h2><ul>${c.zdroje.map((z) => `<li>${radek(z)}</li>`).join("")}</ul></section>`
                : ""
            }
            <p class="art-disclaimer" id="upozorneni">Článek je obecná informace, ne finanční poradenství ani doporučení. Změny ve smlouvě proberte s finančním poradcem nebo pojišťovnou.</p>
          </div>
          <aside class="art-side">
            <div class="art-side-in">
              <nav class="art-toc" aria-label="Obsah článku"><span class="art-toc-title">V článku</span>${obsah("art-toc-item")}</nav>
              <div class="art-sticky">
                <span class="art-kicker"><span class="light"></span>Kontrola smlouvy</span>
                <b>Stačí vám vaše životní pojištění?</b>
                <p>Nahrajte smlouvu a za pár minut uvidíte, kde krytí nestačí.</p>
                <a class="art-sticky-btn" href="/#nahrat">Zkontrolovat smlouvu</a>
                <span class="art-note"><i data-i="lock" data-s="12"></i>Osobní údaje se odstraní ve vašem prohlížeči</span>
              </div>
            </div>
          </aside>
        </div>
      </article>
      ${
        ostatni.length
          ? `<section class="art-related wrap" aria-labelledby="dalsi-clanky">
        <h2 id="dalsi-clanky">Další průvodce</h2>
        ${ostatni.map(dalsiRadek).join("\n        ")}
      </section>`
          : ""
      }${ZAVER}
    </main>${PATA}`;
  // Texty článků na sebe odkazují krátkou adresou; na webu jsou články pod /pruvodce.
  return [c, ...ostatni].reduce((html, p) => html.replaceAll(`href="/${p.slug}"`, `href="${adresaClanku(p.slug)}"`), stranka);
}

const VYPIS = {
  title: "Průvodce životním pojištěním | Finkontrolka",
  h1: "Průvodce životním pojištěním",
  popis: "Srozumitelně o tom, jak životní pojištění funguje, na co se ve smlouvě dívat a co si ověřit, než ji změníte nebo ukončíte.",
};

const meta = (p: Polozka) => `<time datetime="${p.datumIso}">${esc(p.datum)}</time> · ${p.minut} min`;

const radekVypisu = (p: Polozka) => `<a class="art-row" href="${adresaClanku(p.slug)}" data-kategorie="${esc(p.kategorie)}">
          <span class="art-row-meta"><span class="art-cat">${esc(p.kategorie)}</span><span class="art-row-date">${meta(p)}</span></span>
          <span class="art-row-copy"><span class="art-row-title">${esc(p.h1)}</span><span class="art-row-text">${esc(p.popis)}</span></span>
          <i data-i="arrow-up-right" data-s="22"></i>
        </a>`;

const PRUH = `<div class="art-band-wrap">
          <div class="art-band">
            <div class="art-band-copy"><b>Stačí vám vaše životní pojištění?</b><span>Nahrajte smlouvu a za pár minut uvidíte, kde krytí nestačí. Osobní údaje se odstraní ve vašem prohlížeči.</span></div>
            <a class="art-band-btn" href="/#nahrat">Zkontrolovat smlouvu<i data-i="arrow-right" data-s="16"></i></a>
          </div>
        </div>`;

export function strankaVypisu(clanky: Polozka[]): string {
  const [hlavni, ...dalsi] = clanky;
  const kategorie = [...new Set(clanky.map((c) => c.kategorie))];
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${WEB}/pruvodce#stranka`,
        name: VYPIS.h1,
        description: VYPIS.popis,
        inLanguage: "cs",
        url: `${WEB}/pruvodce`,
        publisher: ORGANIZACE,
      },
      drobecky([
        ["Finkontrolka", "/"],
        ["Průvodce", "/pruvodce"],
      ]),
      {
        "@type": "ItemList",
        itemListElement: clanky.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.h1, url: `${WEB}${adresaClanku(c.slug)}` })),
      },
    ],
  };
  // Filtr má smysl až s více kategoriemi.
  const stitky =
    kategorie.length > 1
      ? `<div class="art-chips" role="group" aria-label="Kategorie">
          <button type="button" class="art-chip active" data-filtr="" aria-pressed="true">Vše</button>
          ${kategorie.map((k) => `<button type="button" class="art-chip" data-filtr="${esc(k)}" aria-pressed="false">${esc(k)}</button>`).join("\n          ")}
        </div>`
      : "";
  const radky = dalsi.map(radekVypisu);
  // Výzva ke kontrole patří za druhý řádek; když je řádků méně, je na konci.
  radky.splice(Math.min(2, radky.length), 0, PRUH);

  return `${hlava({ title: VYPIS.title, popis: VYPIS.popis, adresa: "/pruvodce", typ: "website", data, obrazekAlt: VYPIS.h1 })}
    <main>
      <header class="art-list-head wrap">
        <h1>${VYPIS.h1}</h1>
        <p>${VYPIS.popis}</p>
        ${stitky}
      </header>
      <div class="art-list wrap">
        <article class="art-featured" data-kategorie="${esc(hlavni.kategorie)}">
          <div class="art-featured-copy">
            <span class="art-featured-meta"><span class="art-cat">${esc(hlavni.kategorie)}</span><span>· ${hlavni.minut} min čtení · <time datetime="${hlavni.datumIso}">${esc(hlavni.datum)}</time></span></span>
            <h2><a href="${adresaClanku(hlavni.slug)}">${esc(hlavni.h1)}</a></h2>
            <p>${esc(hlavni.popis)}</p>
            <a class="art-read" href="${adresaClanku(hlavni.slug)}" aria-label="Číst průvodce: ${esc(hlavni.h1)}">Číst průvodce<i data-i="arrow-right" data-s="16"></i></a>
          </div>
          <div class="art-fact"><span>Z průvodce</span><p>${esc(hlavni.veta)}</p></div>
        </article>
        ${radky.join("\n        ")}
      </div>${ZAVER}
    </main>${PATA}`;
}

/** Stránka pro neexistující adresu. */
export function stranka404(): string {
  return `${hlava({
    title: "Stránka nenalezena | Finkontrolka",
    popis: "Tato adresa na Finkontrolce neexistuje.",
    adresa: "/404.html",
    typ: "website",
    data: { "@context": "https://schema.org", "@type": "WebPage", name: "Stránka nenalezena" },
  }).replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex" />')}
    <main class="doc-page art-404">
      <h1>Tahle stránka neexistuje</h1>
      <p class="lead">Adresa se možná změnila, nebo je v ní překlep.</p>
      <ul>
        <li><a href="/">Kontrola životního pojištění</a></li>
        <li><a href="/pruvodce">Průvodce životním pojištěním</a></li>
        <li><a href="/zdroje.html">Zdroje a metodika</a></li>
      </ul>
    </main>${PATA}`;
}

/**
 * Sekce na homepage podle návrhu („Guide Articles“): tři karty podle toho, co čtenář řeší,
 * a řádek s ostatními průvodci. Odkazem je název článku, klikací je celá karta.
 */
export function sekceNaHomepage(clanky: Polozka[]): string {
  const clanek = (slug: string) => {
    const c = clanky.find((x) => x.slug === slug);
    if (!c) throw new Error(`Sekce na homepage odkazuje na článek ${slug}, který neexistuje.`);
    return c;
  };
  return `<section class="section surface wrap guide-articles" id="clanky" aria-labelledby="clanky-nadpis">
          <h2 id="clanky-nadpis">Průvodce životním pojištěním</h2>
          <div class="ga-cols">
            ${NA_UVODU.karty
              .map((k) => {
                const c = clanek(k.slug);
                // Karta s kotvou vede dolním odkazem rovnou na kalkulačku, název dál na článek.
                const dole = k.kotva
                  ? `<a class="ga-more" href="${adresaClanku(c.slug)}${k.kotva}">${esc(k.odkaz)}<i data-i="arrow-right" data-s="18"></i></a>`
                  : `<span class="ga-more" aria-hidden="true">${esc(k.odkaz)}<i data-i="arrow-right" data-s="18"></i></span>`;
                return `<article class="ga-card${k.kotva ? " ga-card--tint" : ""}">
              <span class="ga-topic"><i data-i="${k.ikona}" data-s="18"></i>${esc(k.tema)}</span>
              <h3><a href="${adresaClanku(c.slug)}">${esc(k.nadpis)}</a></h3>
              <p>${esc(k.popisek)}</p>
              ${dole}
            </article>`;
              })
              .join("\n            ")}
          </div>
          <nav class="ga-more-row" aria-label="Další průvodci">
            ${NA_UVODU.dalsi.map((d) => `<a href="${adresaClanku(clanek(d.slug).slug)}">${esc(d.text)}<i data-i="arrow-up-right" data-s="16"></i></a>`).join("\n            ")}
            <a class="ga-all" href="/pruvodce">Přehled průvodců<i data-i="arrow-right" data-s="18"></i></a>
          </nav>
        </section>`;
}
