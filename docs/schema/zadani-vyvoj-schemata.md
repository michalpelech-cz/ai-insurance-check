# Zadání pro vývoj: věcná schémata v průvodcích Finkontrolky

Projekt: **Finkontrolka (finkontrolka.cz)**. Nesouvisí s NALADA.

## Cíl
Do 7 průvodců vložit po jednom (u Výpovědi dvě) věcné schéma, které čtenáři rychle ukáže rozhodnutí nebo strukturu. Předlohy jsou v Mermaid v souborech v této složce – slouží jen jako obsahová a strukturní předloha.

## Technický požadavek
- Implementovat jako **lehké responzivní HTML/CSS komponenty** (preferováno – karty, šipky přes CSS/inline SVG ikonu) nebo **inline SVG** s textem jako skutečnými `<text>` uzly.
- **Na produkci NEpoužívat klientskou knihovnu `mermaid.js`** ani jinou JS knihovnu pro diagramy, ani rastrové obrázky s textem. Důvody: LCP/INP a indexovatelnost textu.
- Bez JS pro zobrazení; komponenta musí fungovat i bez JS. Žádné externí fonty/requesty navíc.
- Jedna znovupoužitelná komponenta (např. `<Schema>` s variantami `flow`, `decision`, `columns`), data schémat jako konstanty – texty přesně podle souborů (nepřidávat čísla, lhůty, paragrafy).

## Vizuál
- Sladit se stávajícím stylem Finkontrolky (zelené akcenty, světlé pozadí, stejné fonty a radius jako karty průvodců na homepage).
- Vysoký kontrast (text min. WCAG AA 4,5:1), čisté 1px rámečky, výsledky „Nedodaňuje se“ jako zelený štítek, „Dodaňuje se“/varování neutrálně oranžově/tmavě – ne křiklavě červeně.
- Desktop: max šířka obsahu článku, sloupce/řady dle souboru. Mobil (< 640 px): vše **svisle pod sebou**, šipky dolů, žádný horizontální scroll, min. písmo 15 px.
- Paragrafy v uzlech menším písmem (nepovinné, mohou zůstat jen v textu článku).

## Přístupnost a SEO
- Obal `<figure role="figure" aria-label="…">` + `<figcaption>` (texty v souborech).
- Text schématu je skutečný text v DOMu (ne obrázek). U inline SVG `<title>`/`<desc>` + aria-label.
- Pořadí v DOMu = logické pořadí čtení (otázka → Ano/Ne → výsledek). Šipky dekorativní `aria-hidden="true"`.
- Schéma nesmí nahradit text článku – článek zůstává beze změny, schéma je doplněk.

## Soubory → URL → místo vložení
| Soubor | URL | Místo vložení |
| --- | --- | --- |
| `zruseni-dodaneni-rozhodovaci-strom.md` | `/pruvodce/zruseni-zivotniho-pojisteni-a-dodaneni` | Na konec H2 „Kdy při zrušení životního pojištění musíte dodaňovat (smlouvy před vs. od roku 2024)“, těsně před H2 „Kalkulačka: kolik přibližně dodaníte“. |
| `dane-dve-danove-vyhody.md` | `/pruvodce/zivotni-pojisteni-a-dane` | Na konec H2 „Kolik lze odečíst“ (před H2 „Rizikové a investiční životní pojištění a daně“). Pozn.: údaj 50 000 Kč a lhůta 15. února jsou v doplňku dane-doplneni.md – schéma nasadit až současně s ním. |
| `rizikove-vs-investicni-kam-jde-platba.md` | `/pruvodce/rizikove-vs-investicni-zivotni-pojisteni` | Na začátek H2 „Přehled rozdílů: rizikové vs. investiční životní pojištění“ (nad tabulku). |
| `investicni-rozpad-platby.md` | `/pruvodce/investicni-zivotni-pojisteni` | Uvnitř H2 „Jak se platba dělí: rizika, poplatky a investice“, hned za odrážkový seznam tří míst (před odstavec „Poměr se liší smlouvu od smlouvy“). |
| `vypoved-zpusoby-ukonceni.md` | `/pruvodce/vypoved-zivotniho-pojisteni` | Schéma A (pořadí): na konec H2 „Proč nerušit starou smlouvu, dokud není přijatá nová“ místo/vedle číslovaného seznamu 4 kroků. Schéma B (cesty a lhůty): na začátek H2 „Výpověď životního pojištění a další způsoby ukončení: lhůty podle zákona“ nad tabulku. |
| `odkupne-proc-nizsi.md` | `/pruvodce/odkupne-zivotni-pojisteni` | Uvnitř H2 „Proč může být odkupné nižší“, hned pod úvodní větu, nad odrážky. |
| `kontrola-anonymni-tok.md` | `/pruvodce/kontrola-zivotniho-pojisteni` | Na začátek H2 „Jak projít smlouvu s Finkontrolkou“ (pod H2 „Proč kontrolovat anonymně“). Má smysl: odpovídá na hlavní obavu (osobní údaje) a vede do nástroje. |

Závislost: `dane-dve-danove-vyhody.md` používá údaje z `docs/clanky/dane-doplneni.md` (50 000 Kč, 15. února) – nasadit až s tímto doplněním. `zruseni-dodaneni-rozhodovaci-strom.md` patří do nového průvodce (nasazení spolu s ním a kalkulačkou).

## Závazná pravidla obsahu
Žádné vymyšlené částky ani lhůty, žádné názvy pojišťoven, žádné sliby úspor nebo výnosů, žádné „nejlepší“. Disclaimer článku zůstává.

## Checklist po nasazení
- [ ] Šířka 360 px (Chrome DevTools): žádný horizontální scroll, vše svisle, čitelné.
- [ ] Šířka 768 px a desktop 1280 px: rozložení dle souboru.
- [ ] Texty a čísla 1:1 se soubory schémat a s článkem.
- [ ] Zobrazení se vypnutým JS (text v HTML zdroji – ověřit `curl`).
- [ ] Žádný request na mermaid.js / CDN; žádný nový obrázek s textem.
- [ ] PageSpeed Insights mobil: LCP, INP, CLS beze zhoršení proti stavu před nasazením (CLS < 0,1).
- [ ] Kontrast AA, `<figure>` + `<figcaption>` přítomny, čtečka čte ve správném pořadí.
- [ ] Rich Results / HTML validní, `sitemap.xml` beze změny (kromě nových průvodců).
