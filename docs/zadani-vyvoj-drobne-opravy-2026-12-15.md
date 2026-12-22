# Zadání pro vývoj: drobné opravy na finkontrolka.cz

<!-- Finkontrolka · zadání pro vývoj · 15. 12. 2026 · vychází z živé kontroly webu po nasazení článků -->

Stav ověřený na živém webu 15. 12. 2026 kolem 18:00 (pražského času), přes `curl --resolve` a skutečnou IP z DoH. Cesty k souborům jsou podle repozitáře `ai-insurance-check` na Macu (větev `main`, poslední commit `362c080`). Nic v kódu jsem neměnil.

## Přehled

| # | Co | Kde | Priorita |
| --- | --- | --- | --- |
| 1 | Pasáž „Daň z vyplacené částky“ vyšla bez potvrzení daňovým poradcem | /pruvodce/zivotni-pojisteni-a-dane | střední |
| 2 | `datePublished` se přepsalo na 2026-12-15 | /pruvodce/vypoved-zivotniho-pojisteni, /pruvodce/investicni-zivotni-pojisteni | nízká |
| 3 | Věta o zkušebním provozu: zdroj a web | – | **už opraveno, nedělat** |
| 4 | www přesměrovává dvakrát | http://www.finkontrolka.cz/… | nízká |
| 5 | `/zdroje.html/` a `/soukromi.html/` vracejí 404 | server/web.ts | nízká |
| 6 | Chybí `og:image:alt` | /pruvodce a všech 5 průvodců | nízká |
| 7 | Drobečky: pozice 2 a 3 mají stejnou URL | všech 5 průvodců | nízká |
| 8 | Anglický text odkazu „homepage“ | /pruvodce/kontrola-zivotniho-pojisteni | nízká |
| 9 | Karty Daně a Odkupné na homepage | homepage | volitelné, rozhodne Michal |

## Společné: kontrola přes curl

Box i některé sítě překládají finkontrolka.cz na jinou IP, proto se hodí `--resolve`. IP si zjistíte přes DoH:

```bash
IP=$(curl -s -H 'accept: application/dns-json' 'https://1.1.1.1/dns-query?name=finkontrolka.cz&type=A' \
  | python3 -c 'import sys,json;print([a["data"] for a in json.load(sys.stdin)["Answer"] if a["type"]==1][0])')
echo $IP   # 15. 12. 2026: 104.21.36.242
R="--resolve finkontrolka.cz:443:$IP --resolve finkontrolka.cz:80:$IP --resolve www.finkontrolka.cz:443:$IP --resolve www.finkontrolka.cz:80:$IP"
```

Lokálně po úpravě: `npm run build && npm start` (server běží na portu z `PORT`, případně na výchozím portu), testy `npm test`.

---

## 1. Daně: pasáž „Daň z vyplacené částky“ bez potvrzení poradcem · střední

**Co je špatně:** Na stránce je sekce „Daň z vyplacené částky“ (H3, pod „Dodanění při zrušení životního pojištění“). Říká, že výplata může být příjmem z kapitálového majetku (§ 8 odst. 1 písm. f), základem je výplata snížená o zaplacené pojistné (§ 8 odst. 6) a daň se sráží sazbou 15 % (§ 36 odst. 2 písm. k). Copywriter v poznámkách ke článku sám napsal, že jde o jeho výklad a že by ho měl před vydáním potvrdit daňový poradce (`docs/clanky/zivotni-pojisteni-a-dane.md`, řádek 205). Potvrzení nemám doložené. Nejde o chybu v kódu ani o tvrzení, že text je špatně. Jde o to, že výklad zatím nikdo odborně nepotvrdil.

**Kde:** https://finkontrolka.cz/pruvodce/zivotni-pojisteni-a-dane · zdroj `docs/clanky/zivotni-pojisteni-a-dane.md`, řádky 111–115.

**Oprava (jedna ze dvou možností):**

- **A) Potvrdit u daňového poradce (preferované).** Poradci pošlete přesně tuto pasáž. Pokud ji potvrdí, nic se nemění. Pokud navrhne úpravu, mění se jen to, co poradce výslovně opraví. Nová daňová tvrzení do textu nepřidávejte.
- **B) Do potvrzení pasáž dočasně změkčit nebo skrýt.** Změkčená verze neuvádí paragrafy ani sazbu a odkazuje na pojišťovnu:

```markdown
### Daň z vyplacené částky

Kromě dodanění odpočtů se může danit i samotná výplata. Jestli se z vaší výplaty něco srazí, vám řekne pojišťovna. Pokud si nejste jistí, zeptejte se finančního úřadu nebo daňového poradce.
```

  Skrýt znamená odstranit H3 „Daň z vyplacené částky“ i odstavec pod ním (řádky 111–113). Následující odstavec „Jde o obecný přehled…“ (řádek 115) nechte. Po skrytí odstraňte i položku „Daň z vyplacené částky“ z osnovy v metadatech (řádek 28). Zkontrolujte, jestli na sekci neodkazuje jiný text na webu, a případně odkaz upravte.

  Variantu B berte jako dočasnou. Po vyjádření poradce vraťte potvrzené znění.

**Ověření:**

```bash
curl -s $R https://finkontrolka.cz/pruvodce/zivotni-pojisteni-a-dane | sed 's/\xc2\xa0/ /g' | grep -c 'Daň z vyplacené částky'
# A (potvrzeno): 2 nebo víc (nadpis + osnova), text beze změny
# B (skryto): 0
```

---

## 2. `datePublished` přepsané na 2026-12-15 · nízká

**Co je špatně:** U Výpovědi a Investičního je v Article `datePublished` i `dateModified` nastavené na `2026-12-15`. Před úpravou měly obě stránky `datePublished: 2026-12-09` (stav živého webu z 15. 12. před nasazením). Šablona bere obě data z jednoho řádku „Aktualizováno:“ v Markdownu, takže při změně data úpravy se přepíše i datum vydání. U nových průvodců Daně a Odkupné je 2026-12-15 správně, ty vyšly 15. 12.

**Kde:**
- https://finkontrolka.cz/pruvodce/vypoved-zivotniho-pojisteni
- https://finkontrolka.cz/pruvodce/investicni-zivotni-pojisteni
- šablona `scripts/clanky/stranky.ts`, řádky 176–177 (`datePublished: c.datumIso`, `dateModified: c.datumIso`)
- načtení data `scripts/clanky/clanek.ts`, řádky 83–90 a 139–140
- nastavení `scripts/clanky/nastaveni.ts`

Řádek „Aktualizováno:“ v Markdownu **neměňte**. Z něj se bere viditelný text „Aktualizováno 15. 12. 2026“ a `dateModified`.

**Oprava:** Přidejte do nastavení datum vydání a použijte ho jen pro `datePublished`.

`scripts/clanky/nastaveni.ts`:

```ts
export interface Nastaveni {
  slug: string;
  veta: string;
  /** Datum prvního vydání (ISO). Když chybí, použije se datum z řádku „Aktualizováno:“. */
  vydano?: string;
}

export const CLANKY: Nastaveni[] = [
  { slug: "kontrola-zivotniho-pojisteni", veta: "…", vydano: "2026-12-09" },
  { slug: "investicni-zivotni-pojisteni", veta: "…", vydano: "2026-12-09" },
  { slug: "vypoved-zivotniho-pojisteni", veta: "…", vydano: "2026-12-09" },
  { slug: "odkupne-zivotni-pojisteni", veta: "…", vydano: "2026-12-15" },
  { slug: "zivotni-pojisteni-a-dane", veta: "…", vydano: "2026-12-15" },
];
```

(`veta` nechte, jak je. Tady je zkrácená jen kvůli přehlednosti.)

`scripts/clanky/stranky.ts`, Article:

```ts
        datePublished: c.vydano ?? c.datumIso,
        dateModified: c.datumIso,
```

Volitelně doplňte do `tests/clanky.test.ts` kontrolu, že `datePublished` není pozdější než `dateModified`.

**Ověření:**

```bash
for s in vypoved-zivotniho-pojisteni investicni-zivotni-pojisteni kontrola-zivotniho-pojisteni odkupne-zivotni-pojisteni zivotni-pojisteni-a-dane; do
  echo "$s: $(curl -s $R https://finkontrolka.cz/pruvodce/$s | grep -oE '"date(Published|Modified)":"[^"]*"' | tr '\n' ' ')"
done
```

Očekávaný výstup:

```
vypoved-zivotniho-pojisteni: "datePublished":"2026-12-09" "dateModified":"2026-12-15"
investicni-zivotni-pojisteni: "datePublished":"2026-12-09" "dateModified":"2026-12-15"
kontrola-zivotniho-pojisteni: "datePublished":"2026-12-09" "dateModified":"2026-12-09"
odkupne-zivotni-pojisteni: "datePublished":"2026-12-15" "dateModified":"2026-12-15"
zivotni-pojisteni-a-dane: "datePublished":"2026-12-15" "dateModified":"2026-12-15"
```

---

## 3. Věta o zkušebním provozu · už opraveno, nedělat

Při dřívější kontrole jsem vycházel ze starší kopie dokumentace na boxu, kde na řádku 145 v `kontrola-zivotniho-pojisteni.md` ještě byla věta „Služba je ve zkušebním provozu.“ V repozitáři na Macu je zdroj už srovnaný s webem:

- `docs/clanky/kontrola-zivotniho-pojisteni.md`, řádek 145: „Zatím čte PDF, ne fotky ani skeny.“ (shodné s HEAD, beze změn)
- živá stránka https://finkontrolka.cz/pruvodce/kontrola-zivotniho-pojisteni má stejný text
- „zkušebn“ se nevyskytuje na žádné živé stránce ani v `docs/clanky/`

Bod tím padá. Nic neměňte.

---

## 4. www přesměrovává dvakrát · nízká

**Co je špatně:** `http://www.finkontrolka.cz/` jde přes dva kroky: 301 na `https://www.finkontrolka.cz/` a pak 301 na `https://finkontrolka.cz/`. Totéž platí pro podstránky a adresy s dotazem. `https://www.finkontrolka.cz/` má jeden krok, to je v pořádku. `http://finkontrolka.cz/` má taky jeden krok. Odpovědi posílá Cloudflare (`server: cloudflare`), takže přesměrování vzniká v Cloudflare, ne v `server/web.ts`.

**Kde:** http://www.finkontrolka.cz/ a další cesty na www přes http. Nastavení zóny finkontrolka.cz v Cloudflare.

**Oprava:** V Cloudflare přidejte pravidlo přesměrování (Rules → Redirect Rules), které všechny adresy na www pošle jedním krokem na https apex. Pravidlo musí platit pro http i https.

- Když odpovídá: `http.host eq "www.finkontrolka.cz"`
- Cíl: dynamický výraz `concat("https://finkontrolka.cz", http.request.uri.path)`
- Stav: 301
- Zachovat query string: zapnuto

Pokud má zóna zapnuté „Always Use HTTPS“ a to se provede dřív, http://www půjde pořád nejdřív na https://www. Po nasazení to ověřte příkazem níže. Když dvojitý krok zůstane, je potřeba, aby se pravidlo pro www provedlo před přesměrováním na https.

**Ověření:**

```bash
for u in http://www.finkontrolka.cz/ https://www.finkontrolka.cz/ http://www.finkontrolka.cz/pruvodce/odkupne-zivotni-pojisteni 'http://www.finkontrolka.cz/?x=1'; do
  echo "== $u"; curl -sIL --max-time 20 $R "$u" | grep -iE '^(HTTP|location)'
done
```

Očekávaný výstup pro http://www: jeden 301 s `location: https://finkontrolka.cz/…`, pak 200. Dotaz `?x=1` musí v cíli zůstat.

---

## 5. `/zdroje.html/` vrací 404 · nízká

**Co je špatně:** https://finkontrolka.cz/zdroje.html/ vrací 404, stejně jako https://finkontrolka.cz/soukromi.html/. Adresy bez přípony s lomítkem na konci (`/pruvodce/`, `/pruvodce/…/`) se správně přesměrují přes 301. Na `/zdroje.html/` žádný odkaz na webu nevede, takže jde jen o adresu, kterou může někdo zadat nebo odkázat zvenku.

**Kde:** `server/web.ts`, řádky 58–64. Podmínka hledá soubor `${bezLomitka}.html`, tedy u `/zdroje.html/` soubor `zdroje.html.html`, který neexistuje.

**Oprava:** Přesměrujte i adresy, které už příponou `.html` končí a jejichž soubor existuje:

```ts
  // Adresa s lomítkem na konci patří stránce bez něj; jedna stránka má mít jednu adresu.
  const bezLomitka = rel.replace(/\/+$/, "");
  const existuje =
    bezLomitka === "/kontrola" ||
    existsSync(join(KOREN, `${bezLomitka}.html`)) ||
    (bezLomitka.endsWith(".html") && existsSync(join(KOREN, bezLomitka)));
  if (rel.length > 1 && rel.endsWith("/") && /^\/[\w./-]+$/.test(bezLomitka) && !bezLomitka.includes("..") && existuje) {
    const dotaz = cesta.includes("?") ? cesta.slice(cesta.indexOf("?")) : "";
    res.writeHead(301, { location: bezLomitka + dotaz, "cache-control": "no-cache" }).end();
    return;
  }
```

Do `tests/server.test.ts` k testu „adresu s lomítkem na konci přesměruje trvale…“ (řádek 196) přidejte `/zdroje.html` a `/soukromi.html` do seznamu cest.

**Ověření:**

```bash
for p in /zdroje.html/ /soukromi.html/ '/zdroje.html/?a=1' /pruvodce/ /neexistuje.html/; do
  echo "$p -> $(curl -s -o /dev/null $R -w '%{http_code} %{redirect_url}' "https://finkontrolka.cz$p")"
done
```

Očekávaný výstup:

```
/zdroje.html/ -> 301 https://finkontrolka.cz/zdroje.html
/soukromi.html/ -> 301 https://finkontrolka.cz/soukromi.html
/zdroje.html/?a=1 -> 301 https://finkontrolka.cz/zdroje.html?a=1
/pruvodce/ -> 301 https://finkontrolka.cz/pruvodce
/neexistuje.html/ -> 404
```

---

## 6. Chybí `og:image:alt` · nízká

**Co je špatně:** Rozcestník `/pruvodce` a všech pět průvodců mají `og:image`, ale nemají `og:image:alt`. Homepage, `/zdroje.html` a `/soukromi.html` ho mají.

**Kde:** `scripts/clanky/stranky.ts`, funkce `hlava` (řádky 15–36), za řádkem 34 (`og:image:height`).

**Oprava:** Přidejte do `hlava` nepovinný parametr a vygenerujte alt z nadpisu stránky.

```ts
function hlava(v: { title: string; popis: string; adresa: string; typ: "website" | "article"; data: object; obrazek?: string; obrazekAlt?: string }): string {
```

Za řádek s `og:image:height`:

```ts
    <meta property="og:image:alt" content="${esc(v.obrazekAlt ?? v.title)}" />
```

Volání:
- stránka článku (`strankaClanku`, řádek 216): doplňte `obrazekAlt: c.h1`
- výpis (`strankaVypisu`): doplňte `obrazekAlt: VYPIS.h1` (`VYPIS.h1` je „Průvodce životním pojištěním“)

Výsledné texty:

| Stránka | og:image:alt |
| --- | --- |
| /pruvodce | Průvodce životním pojištěním |
| /pruvodce/kontrola-zivotniho-pojisteni | Jak zkontrolovat životní pojištění: stačí vám smlouva, kterou máte? |
| /pruvodce/investicni-zivotni-pojisteni | Investiční životní pojištění: jak funguje a na co se ptát |
| /pruvodce/vypoved-zivotniho-pojisteni | Výpověď životního pojištění: co zkontrolovat, než smlouvu ukončíte |
| /pruvodce/odkupne-zivotni-pojisteni | Odkupné ze životního pojištění: kolik dostanete při zrušení a kdy |
| /pruvodce/zivotni-pojisteni-a-dane | Životní pojištění a daně: odpočet pojistného a dodanění při zrušení |

Do testu sdílecích obrázků v `tests/clanky.test.ts` (řádek 113) můžete přidat `expect(html).toContain('<meta property="og:image:alt"')`.

**Ověření:**

```bash
for p in /pruvodce /pruvodce/kontrola-zivotniho-pojisteni /pruvodce/investicni-zivotni-pojisteni /pruvodce/vypoved-zivotniho-pojisteni /pruvodce/odkupne-zivotni-pojisteni /pruvodce/zivotni-pojisteni-a-dane; do
  echo "$p: $(curl -s $R https://finkontrolka.cz$p | grep -o '<meta property="og:image:alt"[^>]*>' | sed 's/\xc2\xa0/ /g')"
done
```

Očekávaný výstup: u každé stránky jeden řádek `<meta property="og:image:alt" content="…" />` s textem z tabulky.

---

## 7. Drobečky: pozice 2 a 3 mají stejnou URL · nízká

**Co je špatně:** V BreadcrumbList všech pěti průvodců mají pozice 2 „Průvodce“ i pozice 3 „Životní pojištění“ stejnou adresu `https://finkontrolka.cz/pruvodce`. Kategorie nemá vlastní stránku (komentář v šabloně). Dvě po sobě jdoucí položky se stejnou adresou nic nepřidávají. Viditelná drobečková navigace má stejný problém: „Průvodce“ i „Životní pojištění“ vedou na `/pruvodce`.

**Kde:** všech pět stránek `/pruvodce/<slug>` · `scripts/clanky/stranky.ts`, řádky 184–190 (JSON-LD) a řádek 220 (viditelná navigace) · test `tests/clanky.test.ts`, řádky 68–70.

**Oprava:** Vynechte kategorii ze schématu a ve viditelné navigaci ji udělejte jako text bez odkazu. Štítek kategorie tak zůstane vidět, ale nebude druhým odkazem na stejnou stránku. Novou stránku kategorie nezakládejte.

JSON-LD:

```ts
      drobecky([
        ["Finkontrolka", "/"],
        ["Průvodce", "/pruvodce"],
        [c.h1, adresa],
      ]),
```

Viditelná navigace (řádek 220), nahraďte `<a class="art-crumb-cat" href="/pruvodce">${esc(c.kategorie)}</a>` za:

```html
<span class="art-crumb-cat">${esc(c.kategorie)}</span>
```

Pokud má `.art-crumb-cat` v CSS styl odkazu (podtržení, kurzor), upravte ho pro `span`.

Výsledné schéma:

```json
{
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Finkontrolka", "item": "https://finkontrolka.cz/" },
    { "@type": "ListItem", "position": 2, "name": "Průvodce", "item": "https://finkontrolka.cz/pruvodce" },
    { "@type": "ListItem", "position": 3, "name": "<H1 článku>", "item": "https://finkontrolka.cz/pruvodce/<slug>" }
  ]
}
```

Test na řádku 69 upravte na `["Finkontrolka", "Průvodce", c.h1]`.

**Ověření:**

Uložte jako `drobecky.py` a spusťte pro každý průvodce:

```python
import sys, re, json
t = sys.stdin.read()
for js in re.findall(r'<script type="application/ld\+json">(.*?)</script>', t, re.S):
    d = json.loads(js)
    for n in d.get("@graph", [d]):
        if n.get("@type") == "BreadcrumbList":
            polozky = [(x["position"], x["name"], x["item"]) for x in n["itemListElement"]]
            urls = [p[2] for p in polozky]
            print(len(polozky), "různé URL:", len(set(urls)) == len(urls))
            for p in polozky:
                print("  ", p)
nav = re.search(r'<nav class="art-crumbs".*?</nav>', t, re.S).group(0)
print("  odkazy v navigaci:", re.findall(r'href="([^"]+)"', nav))
```

```bash
for s in kontrola-zivotniho-pojisteni investicni-zivotni-pojisteni vypoved-zivotniho-pojisteni odkupne-zivotni-pojisteni zivotni-pojisteni-a-dane; do
  echo "== $s"; curl -s $R https://finkontrolka.cz/pruvodce/$s | python3 drobecky.py
done
```

Očekávaný výstup: u každého průvodce `3 různé URL: True`, položky Finkontrolka `/`, Průvodce `/pruvodce` a článek. V navigaci jen odkaz `/pruvodce`.

---

## 8. Text odkazu „homepage“ · nízká

**Co je špatně:** Ve zdrojích článku Kontrola je odkaz na `/` s anglickým textem „homepage“: „Finkontrolka: Zdroje a metodika a homepage – pravidla minima a optima…“.

**Kde:** https://finkontrolka.cz/pruvodce/kontrola-zivotniho-pojisteni, sekce Zdroje · zdroj `docs/clanky/kontrola-zivotniho-pojisteni.md`, řádek 184.

**Oprava:** Změňte jen text odkazu, cíl zůstane:

```markdown
- [Finkontrolka: Zdroje a metodika](https://finkontrolka.cz/zdroje.html) a [úvodní stránka](https://finkontrolka.cz/) – pravidla minima a optima, ukázka výsledku, popis anonymizace (ověřeno 9. 12. 2026)
```

**Ověření:**

```bash
curl -s $R https://finkontrolka.cz/pruvodce/kontrola-zivotniho-pojisteni | grep -c '>homepage<'   # očekáváno 0
curl -s $R https://finkontrolka.cz/pruvodce/kontrola-zivotniho-pojisteni | sed 's/\xc2\xa0/ /g' | grep -o '<a href="/">úvodní stránka</a>'   # očekáván 1 výskyt
```

---

## 9. Karty Daně a Odkupné na homepage · volitelné, rozhodne Michal

**Stav:** Sekce „Průvodce životním pojištěním“ na homepage má 3 karty (Kontrola, Investiční, Výpověď). Pod seznamem „7 bodů“ je řádek „Související průvodci: Odkupné ze životního pojištění · Životní pojištění a daně“, takže oba nové průvodce homepage odkazuje. Karty jsou jen navíc. Návrh prolinkování nechává rozhodnutí na Michalovi.

**Kde:** homepage https://finkontrolka.cz/ · `scripts/clanky/stranky.ts`, `sekceNaHomepage` (řádky 371–391), kde `.slice(0, 3)` bere první tři články z `scripts/clanky/nastaveni.ts` · testy `tests/clanky.test.ts` řádek 106 a `e2e/pruchod.spec.ts` řádek 294 (oba čekají 3 karty).

**Oprava, pokud Michal karty chce:** Vyberte karty jmenovitě, ne podle pořadí ve výpisu, aby se pořadí na rozcestníku nemuselo měnit.

```ts
/** Sekce na homepage: ručně vybrané články. Odkazem je jen název, klikací je celý sloupec. */
const NA_HOMEPAGE = [
  "kontrola-zivotniho-pojisteni",
  "investicni-zivotni-pojisteni",
  "vypoved-zivotniho-pojisteni",
  "odkupne-zivotni-pojisteni",
  "zivotni-pojisteni-a-dane",
];

export function sekceNaHomepage(clanky: Polozka[]): string {
  const vybrane = NA_HOMEPAGE.map((s) => clanky.find((c) => c.slug === s)).filter((c): c is Polozka => Boolean(c));
  return `… ${vybrane.map( … stejná šablona karty … )} …`;
}
```

Karty se vygenerují ze štítku, nadpisu a popisku v metadatech článků. Hotové HTML obou nových karet ve stejném stylu jako stávající:

```html
<article class="ga-item">
  <span class="art-cat">Odkupné</span>
  <h3><a href="/pruvodce/odkupne-zivotni-pojisteni">Odkupné ze životního pojištění: kolik a kdy</a></h3>
  <p>Kdy máte nárok na odkupné, proč může být nižší než hodnota účtu a kdy ho pojišťovna vyplatí.</p>
</article>
<article class="ga-item">
  <span class="art-cat">Daně</span>
  <h3><a href="/pruvodce/zivotni-pojisteni-a-dane">Životní pojištění a daně: odpočet a dodanění</a></h3>
  <p>Kdy lze pojistné odečíst od základu daně a kdy se při zrušení smlouvy dodaňuje.</p>
</article>
```

Rozvržení: `.ga-cols` je řádek (`display: flex`), pod 900 px sloupec. Pět karet vedle sebe bude úzkých, proto na šířku nad 900 px zvažte mřížku, například:

```css
.ga-cols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 40px; }
```

Pak upravte oba testy z 3 na 5 karet.

**Ověření:**

```bash
curl -s $R https://finkontrolka.cz/ | grep -o 'class="ga-item"' | wc -l
# dnes 3; po přidání karet 5
curl -s $R https://finkontrolka.cz/ | grep -oE '<h3><a href="/pruvodce/[^"]+">[^<]+</a></h3>'
```

---

## Po nasazení

- [ ] `npm test`, `npm run typecheck` a `npm run lint` projdou. Pokud jste měnili počet karet, projde i `npm run e2e`.
- [ ] **1 Daně:** poradce pasáž potvrdil (beze změny), nebo je nasazená změkčená či skrytá verze.
- [ ] **2 Data:** Výpověď a Investiční mají `datePublished` 2026-12-09 a `dateModified` 2026-12-15. Kontrola má obojí 2026-12-09. Daně a Odkupné mají obojí 2026-12-15. Viditelný text „Aktualizováno“ se nezměnil.
- [ ] **3 Zkušební provoz:** nic se neměnilo.
- [ ] **4 www:** `http://www.finkontrolka.cz/` i podstránky jdou na `https://finkontrolka.cz/…` jedním 301 a query string zůstává.
- [ ] **5 Lomítko:** `/zdroje.html/` a `/soukromi.html/` vracejí 301 na verzi bez lomítka. `/neexistuje.html/` vrací 404.
- [ ] **6 og:image:alt:** je na `/pruvodce` a všech pěti průvodcích.
- [ ] **7 Drobečky:** BreadcrumbList má 3 položky s různými URL. V navigaci není odkaz „Životní pojištění“ na `/pruvodce`.
- [ ] **8 homepage:** text odkazu je „úvodní stránka“ a „homepage“ se na stránce nevyskytuje.
- [ ] **9 Karty:** jen pokud je Michal schválil. Homepage má 5 karet a na šířku nad 900 px nejsou karty namačkané.
- [ ] Všechny stránky `/`, `/pruvodce`, pět průvodců, `/zdroje.html` a `/soukromi.html` vracejí 200. Canonical, title a meta se nezměnily.
- [ ] Sitemapu ani žádost o indexaci v GSC kvůli těmto drobnostem posílat nemusíte. Znovuodeslání sitemapy kvůli novým článkům je samostatný krok, který čeká na Michalův souhlas.
