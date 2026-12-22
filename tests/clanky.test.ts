import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nactiClanky } from "../scripts/clanky";
import { bloky, kotva, radek } from "../scripts/clanky/markdown";
import { otiskObrazku } from "../scripts/clanky/og";
import og from "../scripts/clanky/og.json";
import { sekceNaHomepage, strankaClanku, strankaVypisu } from "../scripts/clanky/stranky";

const clanky = nactiClanky();
const bezMezer = (s: string) => s.replace(/\s+/g, " ");

describe("převod Markdownu", () => {
  it("rozezná nadpisy, seznamy, citace a tabulky", () => {
    const b = bloky("# Nadpis\n\nPrvní\nřádek.\n\n- a\n- b\n\n1. x\n2. y\n\n> citace\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n");
    expect(b.map((x) => x.typ)).toEqual(["nadpis", "odstavec", "seznam", "seznam", "citace", "tabulka"]);
    expect(b[1]).toMatchObject({ text: "První řádek." });
    expect(b[3]).toMatchObject({ cislovany: true, polozky: ["x", "y"] });
    expect(b[5]).toMatchObject({ hlavicka: ["A", "B"], radky: [["1", "2"]] });
  });

  it("značky HTML nepřebírá a odkazy rozlišuje na vlastní a cizí", () => {
    expect(radek('<script>alert(1)</script> "x"')).toBe("&lt;script&gt;alert(1)&lt;/script&gt; &quot;x&quot;");
    expect(radek("[Kontrola](https://finkontrolka.cz/#nahrat) a [článek](/vypoved-zivotniho-pojisteni)")).toBe(
      '<a href="/#nahrat">Kontrola</a> a <a href="/vypoved-zivotniho-pojisteni">článek</a>',
    );
    expect(radek("[§ 2805 písm. a)](https://www.zakonyprolidi.cz/cs/2012-89#p2805)")).toBe(
      '<a href="https://www.zakonyprolidi.cz/cs/2012-89#p2805" target="_blank" rel="noopener noreferrer">§ 2805 písm. a)</a>',
    );
    expect(radek("[klik](javascript:alert(1))")).not.toContain("href");
    expect(kotva("Výpověď, nebo odstoupení?")).toBe("vypoved-nebo-odstoupeni");
  });
});

describe("články", () => {
  it("načte všechny s titulkem, popisem, otázkami a zdroji", () => {
    expect(clanky.map((c) => c.slug)).toEqual([
      "kontrola-zivotniho-pojisteni",
      "investicni-zivotni-pojisteni",
      "vypoved-zivotniho-pojisteni",
      "odkupne-zivotni-pojisteni",
      "zivotni-pojisteni-a-dane",
      "zruseni-zivotniho-pojisteni-a-dodaneni",
      "rizikove-vs-investicni-zivotni-pojisteni",
    ]);
    for (const c of clanky) {
      expect(c.title.length).toBeLessThanOrEqual(60);
      expect(c.popis.length).toBeLessThanOrEqual(155);
      expect(c.title).not.toMatch(/znaků/);
      expect(c.otazky.length).toBeGreaterThanOrEqual(4);
      expect(c.zdroje.length).toBeGreaterThan(0);
      expect(c.datumIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("věta do rámečku „Z průvodce“ je v článku doslova", () => {
    for (const c of clanky) expect(bezMezer(readFileSync(`docs/clanky/${c.slug}.md`, "utf8"))).toContain(bezMezer(c.veta));
  });

  it("stránka článku má strukturovaná data a nic z poznámek pro SEO", () => {
    for (const c of clanky) {
      const html = strankaClanku(
        c,
        clanky.filter((x) => x !== c),
      );
      expect(html).not.toMatch(/Poznámky pro SEO|Osnova \(H2|Zástupné texty|znaků\)/);
      expect(html).toContain(`<link rel="canonical" href="https://finkontrolka.cz/pruvodce/${c.slug}" />`);
      const data = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)![1]);
      const typy = data["@graph"].map((x: { "@type": string }) => x["@type"]);
      expect(typy).toEqual(["Article", "BreadcrumbList", "FAQPage"]);
      // Drobečky ve schématu: Průvodce › článek.
      expect(data["@graph"][1].itemListElement.map((x: { name: string }) => x.name)).toEqual(["Finkontrolka", "Průvodce", c.h1]);
      // Kategorie nemá vlastní stránku, proto není položkou schématu ani odkazem.
      expect(/<nav class="art-crumbs".*?<\/nav>/s.exec(html)![0].match(/href="/g)).toHaveLength(1);
      expect(data["@graph"][0].datePublished <= data["@graph"][0].dateModified).toBe(true);
      expect(html).toContain('<meta property="og:image:alt"');
      // Autorem je web, jméno člověka se na stránce ani v datech neuvádí.
      expect(data["@graph"][0].author).toMatchObject({ "@type": "Organization", name: "Finkontrolka.cz" });
      expect(html).not.toContain("art-avatar");
      const faq = data["@graph"][2].mainEntity;
      expect(faq).toHaveLength(c.otazky.length);
      // Strukturovaná data odpovídají viditelným otázkám.
      for (const o of faq) {
        expect(html).toContain(`<h3>${radek(o.name)}</h3>`);
        expect(o.acceptedAnswer.text.length).toBeGreaterThan(20);
        expect(o.acceptedAnswer.text).not.toMatch(/\]\(|\*\*/);
      }
      // Odkazy na ostatní články vedou na existující stránky.
      for (const [, cil] of html.matchAll(/href="\/([a-z0-9/-]+)"/g)) expect(["pruvodce", ...clanky.map((x) => `pruvodce/${x.slug}`)]).toContain(cil);
      // Shrnutí „Ve zkratce“ je v rámečku po větách a v textu se neopakuje jako nadpis.
      expect(c.zkratka.length).toBeGreaterThanOrEqual(3);
      expect(html).toContain('<h2 id="ve-zkratce">Ve zkratce</h2>');
      expect(html.match(/Ve zkratce/g)).toHaveLength(1);
      expect(c.kategorie).toBe("Životní pojištění");
    }
  });

  it("kalkulačka dodanění je v článku místo značky a nikde jinde", () => {
    for (const c of clanky) {
      const html = strankaClanku(c, []);
      expect(html).not.toContain("KALKULACKA_DODANENI");
      expect(html.includes('id="kalkulacka-dodaneni"')).toBe(c.slug === "zruseni-zivotniho-pojisteni-a-dodaneni");
    }
  });

  it("výpis odkazuje na všechny články a sitemap je zná", () => {
    const html = strankaVypisu(clanky);
    const sitemap = readFileSync("public/sitemap.xml", "utf8");
    expect(sitemap).toContain("<loc>https://finkontrolka.cz/pruvodce</loc>");
    for (const c of clanky) {
      expect(html).toContain(`href="/pruvodce/${c.slug}"`);
      expect(sitemap).toContain(`<loc>https://finkontrolka.cz/pruvodce/${c.slug}</loc>`);
    }
  });

  it("sekce na homepage má tři karty podle návrhu a odkazy na ostatní průvodce", () => {
    const html = sekceNaHomepage(clanky);
    expect(html.match(/class="ga-card/g)).toHaveLength(3);
    // Každý průvodce je v sekci odkázaný právě jednou svým názvem, karta dodanění navíc vede na kalkulačku.
    for (const c of clanky) expect(html.split(`href="/pruvodce/${c.slug}"`)).toHaveLength(2);
    expect(html).toContain('href="/pruvodce/zruseni-zivotniho-pojisteni-a-dodaneni#kalkulacka-dodaneni"');
    expect(html).toContain('href="/pruvodce">Přehled průvodců');
    expect(clanky.map((c) => c.karta.stitek)).toEqual(["Kontrola", "Investiční", "Výpověď", "Odkupné", "Daně", "Dodanění", "Srovnání typů"]);
    // Štítek neopakuje název kategorie, ten už je v nadpisu sekce.
    expect(html).not.toContain(">Životní pojištění<");
    expect(html).not.toMatch(/Číst více/);
  });

  it("každý článek má vlastní sdílecí obrázek, který odpovídá jeho nadpisu a štítku", () => {
    for (const c of clanky) {
      expect(existsSync(`public/og/pruvodce/${c.slug}.png`)).toBe(true);
      // Když tohle selže, změnil se nadpis nebo štítek: spusťte npm run og.
      expect((og as Record<string, string>)[c.slug]).toBe(otiskObrazku(c));
      const html = strankaClanku(c, []);
      expect(html).toContain(`<meta property="og:image" content="https://finkontrolka.cz/og/pruvodce/${c.slug}.png" />`);
      expect(html).toContain(`<meta name="twitter:image" content="https://finkontrolka.cz/og/pruvodce/${c.slug}.png" />`);
    }
  });

  describe("schémata v průvodcích", () => {
    it("každý průvodce má své schéma jako figure s popiskem, na místě podle zadání", () => {
      const pocty: Record<string, number> = { "vypoved-zivotniho-pojisteni": 2 };
      for (const c of clanky) {
        const html = strankaClanku(c, clanky);
        const figury = html.match(/<figure class="sch [^>]*role="figure" aria-label="[^"]+">[\s\S]*?<\/figure>/g) ?? [];
        expect(figury, c.slug).toHaveLength(pocty[c.slug] ?? 1);
        for (const f of figury) {
          expect(f).toMatch(/<figcaption>[^<]+<a href="#upozorneni">/);
          expect(f).not.toMatch(/<img|<script|mermaid/);
        }
        expect(html).toContain('id="upozorneni"');
      }
      const poradi = (slug: string, ...casti: string[]) => {
        const html = strankaClanku(clanky.find((c) => c.slug === slug)!, clanky);
        // Každou část hledá až za tou předchozí.
        let od = 0;
        for (const cast of casti) {
          od = html.indexOf(cast, od);
          expect(od, `${slug}: ${cast}`).toBeGreaterThanOrEqual(0);
          od += cast.length;
        }
      };
      poradi("zruseni-zivotniho-pojisteni-a-dodaneni", 'id="schema-dodaneni"', 'id="kalkulacka-kolik-priblizne-dodanite"', 'id="kalkulacka-dodaneni"');
      poradi("zivotni-pojisteni-a-dane", 'id="kolik-lze-odecist"', 'id="schema-danove-vyhody"', 'id="rizikove-a-investicni');
      poradi("rizikove-vs-investicni-zivotni-pojisteni", 'id="prehled-rozdilu', 'id="schema-kam-jde-platba"', "<table");
      poradi("investicni-zivotni-pojisteni", 'id="jak-se-platba-deli', "</ul>", 'id="schema-rozpad-platby"', "Poměr se liší");
      poradi(
        "vypoved-zivotniho-pojisteni",
        "</ol>",
        'id="schema-poradi-kroku"',
        'id="vypoved-zivotniho-pojisteni-a-dalsi',
        'id="schema-zpusoby-ukonceni"',
        "<table",
      );
      poradi("odkupne-zivotni-pojisteni", 'id="proc-muze-byt-odkupne-nizsi"', 'id="schema-proc-nizsi"', "Část pojistného šla");
      poradi("kontrola-zivotniho-pojisteni", 'id="jak-projit-smlouvu', 'id="schema-anonymni-kontrola"', "Průvodce výše");
    });
  });
});
