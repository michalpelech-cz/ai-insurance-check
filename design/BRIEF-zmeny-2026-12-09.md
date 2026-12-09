# Brief: krok 2, nápověda ke skrývání textu (9. 12. 2026)

Zdroj pravdy: `design/kontrola-pojisteni.pen`, frame
`Kontrola – Soustředěný režim (krok 2)`. Stejný výpis je na plátně v
`Brief pro vývoj` → „Změny z 8. 12.“, bod 9.

## Proč

Uživatel teď nemá jak zjistit, že může v textu cokoli označit a skrýt před
AI. Funkci proto skoro nikdo nepoužije.

## Úpravy

1. **Popis pod nadpisem** „Tohle je vše, co uvidí AI.“ končí novou větou:
   „Cokoli dalšího můžete myší označit a skrýt.“
2. **Nápovědní pruh** mezi horní lištou (hledání, rychlá kontrola, Skrýt
   označené) a textem smlouvy:
   - podklad `#EEF4FF`, spodní linka `#D5E2FB`, padding 10 × 16 px,
   - ikona lucide `text-select`, 16 px, `#2F5BD3`,
   - tučně (13 px, 600): „Chcete skrýt ještě něco dalšího?“,
   - text (13 px): „Označte ho myší (na mobilu podržte prst) a klikněte na
     „Skrýt označené“.“,
   - vpravo odkaz „Rozumím“ (13 px, 500, `#2F5BD3`).

## Chování

- Pruh se zobrazí při prvním otevření kroku 2.
- Zmizí po kliknutí na „Rozumím“, nebo po prvním skrytí údaje. Tehdy ho
  nahradí pruh „Skryto. O jaký údaj šlo?“.
- Stav pamatovat jen v paměti stránky, ne v localStorage (služba nic
  neukládá).
- Na mobilu musí jít text označit podržením prstu. Plovoucí bublina
  „Skrýt označené“ se zobrazí i u výběru prstem.

---

# Průvodce: výpis a detail (9. 12. 2026)

Návrh: frame `Průvodce – výpis` a `Průvodce – článek` (pod homepage na plátně).
Hlavička, patička a závěrečná výzva jsou stejné jako na homepage, v navigaci
je odkaz „Průvodce“.

## Výpis `/pruvodce`

- H1 „Průvodce životním pojištěním“, perex (max. 640 px).
- Filtr kategorií jako štítky: Vše, Základy, Invalidita, Závažná onemocnění,
  Hypotéka, Rodina, Úrazy. Aktivní je tmavý.
- Hlavní článek: kategorie, doba čtení, datum, velký nadpis, výňatek, odkaz
  „Číst článek“. Vpravo mátový box „Z článku“ s jednou klíčovou větou.
- Řádky článků:
  - vlevo (200 px) kategorie, datum a doba čtení,
  - uprostřed nadpis (24 px) a perex,
  - vpravo šipka.
- Po 2. řádku tmavě zelený CTA pruh „Stačí vám vaše životní pojištění?“
  s tlačítkem „Zkontrolovat smlouvu“, které vede na kontrolu.
- Dole tlačítko „Další články“ (stránkování).

## Detail `/pruvodce/[slug]`

- Drobečková navigace (Průvodce › kategorie), H1 (max. 900 px), autor
  s iniciálami, datum a doba čtení.
- Dva sloupce:
  - text (cca 700 px),
  - sidebar 340 px: obsah článku s aktivní sekcí (zelená linka vlevo)
    a sticky tmavá CTA karta se svítící tečkou, nadpisem „Stačí vám vaše
    životní pojištění?“, tlačítkem „Zkontrolovat smlouvu“ a poznámkou
    o soukromí.
- Text článku:
  - perex 21 px,
  - box „Ve zkratce“ (3 body),
  - H2 30 px s větší mezerou nad nimi, odstavce 18 px / 1,7,
  - příkladová tabulka,
  - mátové CTA uprostřed textu („Stačí vaše invalidita?“ + tlačítko),
  - FAQ k článku (rozbalovací),
  - disclaimer: „Článek je obecná informace, ne finanční poradenství ani
    doporučení. Změny ve smlouvě proberte s finančním poradcem nebo
    pojišťovnou.“
- Pod článkem „Další články“ (3 řádky), pak závěrečná výzva a patička.
- Na mobilu sidebar zmizí, obsah článku je rozbalovací nahoře a CTA karta je
  pod textem.

## SEO

- Statické HTML (server-rendered).
- JSON-LD: `Article` (autor, `datePublished`, `dateModified`),
  `BreadcrumbList`, `FAQPage`.
- Kanonická URL, meta description = perex, vlastní OG obrázek článku.
- Články přidat do sitemap.xml.
- Texty článků jsou obecné vysvětlení, ne doporučení. Platí pravidlo
  formulací bez pokynů.

## Homepage: sekce „Průvodce životním pojištěním“

- Umístění: mezi Slovníčkem a Častými otázkami.
- Nadpis H2 „Průvodce životním pojištěním“, vpravo odkaz „Celý průvodce →“
  na `/pruvodce`.
- Tři sloupce s horní linkou (2 px, barva textu), bez karet a stínů:
  - kategorie (14 px, zelená),
  - **název článku jako odkaz** (22 px, 600). Text odkazu je skutečný název
    článku, nikdy „Číst více“,
  - jedna věta, co se čtenář dozví (15 px, šedá).
- Celý sloupec je klikací, ale odkazem v HTML je jen název (`<a>` kolem
  nadpisu, rozšíření klikací plochy přes CSS).
- Články vybírat ručně (nejdůležitější), ne automaticky nejnovější.
  V návrhu: „Výpověď životního pojištění: co zkontrolovat“, „Jak vysoká má
  být pojistná částka u invalidity“, „Klesající, nebo pevná pojistná
  částka? Kdy která dává smysl“.

---

# OG obrázek pro články (šablona)

Návrh: frame `OG článek – šablona` (a dva testy s dlouhým nadpisem). Ukázky:
`design/exports/og-clanek/`. Generovat např. přes Satori / `@vercel/og`
nebo Playwright screenshot HTML šablony. Velikost 1200 × 630 px.

## Rozložení (svislý flex, padding 56 × 72 px)

1. **Horní lišta** (`space-between`):
   - vlevo logo: kroužek 36 px (`#C8F06E` 18 % průhlednost) s tečkou
     16 px `#C8F06E` a září (`0 0 10px #C8F06EB3`), wordmark Geist 28 px,
     „fin“ 700 `#C8F06E`, „kontrolka“ 600 bíle, letter-spacing −0,8 px,
   - vpravo „Průvodce životním pojištěním“, Geist 20 px, 500, `#BFD8CB`.
2. **Pružná mezera.** Blok s nadpisem se drží u spodní části, takže se při
   2 i 3 řádcích roste nahoru.
3. **Blok nadpisu** (mezera 22 px):
   - **štítek** = proměnná `{kategorie}` (Kontrola / Investiční / Výpověď…):
     limetkový podklad `#C8F06E`, radius 999, padding 8 × 16, text Geist
     20 px 600 `#0D3B2C`,
   - **nadpis** = proměnná `{nazev}`: Geist 62 px, 600, letter-spacing
     −2 px, line-height 1,08, bílá, max. šířka 1000 px, max. 3 řádky.
4. Mezera 36 px.
5. **Spodní lišta** (horní linka 1 px `#2A5A48`, padding nahoře 20 px):
   vlevo „Posviťte si na své finance“ 20 px `#BFD8CB`, vpravo
   „finkontrolka.cz“ 20 px 600 `#C8F06E`.

Podklad `#0D3B2C`. Vpravo nahoře jemná radiální záře: kruh 720 px na
pozici (780, −300), `#C8F06E` 12 % → 0 %.

## Délka nadpisu

- 44 znaků (nadpis karty) = 2 řádky, 67 znaků (plné H1) = 2 řádky.
  Rezerva je zhruba na 100 znaků ve 3 řádcích.
- Pokud by nadpis přesto přesáhl 3 řádky, zmenšit písmo na 54 px. Nikdy
  ho neořezávat.
- Mezi jednopísmenné předložky a následující slovo vkládat nezlomitelnou
  mezeru (`z&nbsp;pojistného`, `u&nbsp;invalidity`).
- Soubor ukládat jako `/og/pruvodce/{slug}.png` a odkazovat v `og:image`
  i `twitter:image` daného článku.
