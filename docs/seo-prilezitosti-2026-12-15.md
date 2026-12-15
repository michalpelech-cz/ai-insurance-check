# Finkontrolka.cz – SEO / AEO příležitosti (15. 12. 2026)

Stav k 15. 12. 2026 (Europe/Prague). Navazuje na SEO plán a kontrolu z 9. 12. Starší nálezy tu neopakuju, jen to, co zůstává otevřené. Nic jsem nezakládal, nikam se nehlásil a do kódu nesahal.

Zdroje: **GSC** = Google Search Console (property sc-domain:finkontrolka.cz, přímé čtení), **MM** = Marketing Miner (trh CZ, měsíční objemy, yoy = meziroční změna), **živý web** = HTML stažené 15. 12. přes DoH IP + curl --resolve, **WebSearch** = ruční kontrola výsledků vyhledávání 15. 12. (není to data z MM). Čísla bez zdroje v textu nejsou.

---

## 0. Kde teď jsme (shrnutí)

- **Indexace je v pořádku.** URL Inspection (GSC) u /, /pruvodce, 3 článků a /zdroje.html: všechno „Odesláno a indexováno", Google canonical = náš canonical, robots povoleno. Poslední crawl: článek Výpověď 9. 12. 18:51, Investiční 9. 12. 19:21, Kontrola 9. 12. 20:08, /pruvodce 9. 12. 18:20, / 12. 12. 03:41, /zdroje.html 10. 12. 01:17 (časy Praha). Sitemapa v GSC: načtena 13. 12., 0 chyb, 7 URL; sloupec „indexováno 0 z 7" je zpožděný a neodpovídá URL Inspection – neřešit.
- **Viditelnost je zatím minimální, ale roste od nuly.** GSC (17. 11.–15. 12. 2026; data jsou až od 9. 12., takže „28 dní" = „od spuštění"): **84 zobrazení, 1 klik (CTR 1,19 %), průměrná pozice 41,7**. Zobrazení po dnech: 9. 12. – 3, 10. 12. – 39, 11. 12. – 17, 12. 12. – 6, 13. 12. – 10 (1 klik), 14. 12. – 9 (poslední dny jsou neúplné). Mobil 75 zobrazení (poz. 44,3), desktop 9 (poz. 20,0), vše Česko. Na takto malém vzorku se nedají dělat závěry o trendu – přehodnotit za 3–4 týdny.
- **Podle stránek (GSC):** /pruvodce/vypoved-zivotniho-pojisteni 41 zobr., 1 klik, poz. 34,7 · /pruvodce/investicni-zivotni-pojisteni 31 zobr., 0 klik., poz. 40,0 · /pruvodce/kontrola-zivotniho-pojisteni 8 zobr., poz. 81,5 · / 2 zobr., poz. 40,5 · /pruvodce 2 zobr., poz. 52. Tedy 86 % zobrazení (72 z 84) jdou na dva články, ne na homepage.
- **Dotazy (GSC):** 39 dotazů s údajem (66 zobrazení; zbylých 18 GSC z důvodu anonymizace nezobrazuje). **18 z 39 dotazů má 6 a více slov a tvoří 38 z těch 66 zobrazení (58 %)** – jsou to dlouhé větné otázky („kolik mi z investičního životního pojištění reálně zůstane po poplatcích", „jak poznám nereálné sliby o výnosech…"). Můj výklad (z GSC se to ověřit nedá): část těchto dotazů pravděpodobně vzniká v AI asistentech, které hledají přes Google. Prakticky to znamená psát odpovědi přesně na formulaci otázky.
- **Značka / nástroj nemá v MM měřitelný objem.** „kontrola smlouvy životního pojištění", „kontrola životního pojištění online", „jak zkontrolovat životní pojištění" a podobné (s i bez diakritiky) – MM nevrací žádná data. Provoz tedy půjde přes informační průvodce, ne přes pojmenování nástroje.
- **Technika je v pořádku** (detail v bodech 17–18): všechny stránky 200, title/meta/H1/canonical beze změn, JSON-LD (WebSite, WebApplication, Organization, FAQPage, DefinedTermSet na homepage; CollectionPage + BreadcrumbList + ItemList na /pruvodce; Article + BreadcrumbList + FAQPage v každém článku), OG kompletní, robots.txt otevřený. Od 9. 12. bylo opraveno: /pruvodce/ a /pruvodce/<slug>/ s lomítkem teď dělají 301 na verzi bez lomítka, drobečková navigace má 3 úrovně (Průvodce › Životní pojištění › článek), 404 je HTML s noindex, existuje security.txt.

---

## 1. Priorizovaný seznam

### Vysoká

**1. Článek „Výpověď životního pojištění": přidat slovo „zrušení" a odpověď „dostanu peníze zpět?"**
- Kde: /pruvodce/vypoved-zivotniho-pojisteni (title, H2, FAQ).
- Proč (data): je to stránka s nejvíc zobrazeními (41 z 84, 1 jediný klik webu, GSC) a dostává dotazy na „zrušení" a dopady: „zrušeni životniho pojištěni a jeho dopady" 3 zobr., poz. 26,7; „jak dlouho trva vyplaceni životniho pojištěni" 3 zobr., poz. 49,3; „když přestanu platit" 2 zobr., poz. 32,5; „zrušení životního pojištění" poz. 47; „jak zrušit životní pojištění" poz. 95; „jak vypovědět životní pojištění" poz. 91; „životní pojištění výpověď" poz. 73 (GSC). Podle MM je poptávka po „zrušení" větší než po „výpovědi": zrušení životního pojištění 110 (yoy −53 %) a bez diakritiky 90 (+146 %); jak zrušit životní pojištění 120 (−26 %); ukončení životního pojištění 100 (+53 %); jak vypovědět životní pojištění 70 (+86 %); výpověď životního pojištění 60 (−44 %) (MM). Pozor: 9. 12. jsem u „výpověď" uváděl yoy +110 %, dnešní MM vrací −44 % – meziroční změny v MM kolísají, držel bych se absolutních objemů. MM u „zrušení životního pojištění" ukazuje featured snippet (obtížnost 52), u „výpověď životního pojištění" featured snippet (obtížnost 43).
- Fix: (a) zkusit title „Zrušení životního pojištění: výpověď, odkupné | Finkontrolka" (60 znaků; H1 nechat) – zrušení stojí na prvním místě, výpověď zůstává; (b) do úvodu „Ve zkratce" dát větu, že se ukončení dělá písemně a že peníze zpět se řídí odkupným (zdroj, který už v článku je); (c) přidat do FAQ a/nebo H2 přesně formulované otázky: „Dostanu při zrušení životního pojištění peníze zpět?", „Jak dlouho trvá vyplacení odkupného?" (v článku už je § 2842 – do tří měsíců od doručení žádosti), „Co se stane, když přestanu platit?" (v článku už je § 2804/2838), „Jak zrušit životní pojištění – výpověď, nebo jen přestat platit?". Žádné nové číslo bez zdroje, žádné „ušetříte".
- Priorita: **vysoká** (nízká práce, nejviditelnější stránka).

**2. Článek „Investiční životní pojištění": odpovědi na dlouhé dotazy, které už Google ukazuje**
- Kde: /pruvodce/investicni-zivotni-pojisteni (FAQ + H2).
- Proč (data, GSC): 31 zobrazení, poz. 40,0, 0 kliků; dotazy: „kolik mi z investičního životního pojištění reálně zůstane po poplatcích" (4 zobr., poz. 30,3), „jak poznám nereálné sliby o výnosech investičního životního pojištění" (2, poz. 28), „jak zjistím skutečné výnosy…" (2, poz. 51,5), „že mě u životního pojištění překvapí další poplatky" (3, poz. 51,3), „jak funguje investiční životní pojištění" (2, poz. 41), „investiční životní pojištění" (2, poz. 48), „pojištění investic" (1, poz. 12). Podle MM: investiční životní pojištění 280 (−34 %), co je investiční životní pojištění 70 (+155 %), investiční životní pojištění nevýhody 60 (+74 %), investiční životní pojištění daně 130 (+114 %).
- Fix: přidat 3–4 FAQ s přesnou formulací otázky a krátkou odpovědí z již použitých zdrojů (ČNB, MF): „Kolik mi po poplatcích reálně zůstane?" (odpověď: obecné číslo neexistuje, tři čísla z výpisu + sazebník, modelace nejsou závazné), „Jak poznám nereálné sliby o výnosech?" (ČNB: modelace vychází z předpokládaného zhodnocení a nemusí se naplnit), „Jak zjistím skutečné výnosy?" (výpis, sazebník, písemný dotaz), „Co je investiční životní pojištění?" jako první definice. Sekci o upozorněních ČNB přejmenovat/doplnit o „Nevýhody a rizika" (MM: „nevýhody" 60). Volitelně neutrální FAQ „Která pojišťovna má nejnižší poplatky?" → „Finkontrolka pojišťovny neporovnává ani nedoporučuje; poplatky u své smlouvy zjistíš takto…" (v GSC se objevily 4 takové dotazy s 1–4 zobrazeními; odpověď bez jména pojišťovny).
- Priorita: **vysoká**.

**3. Nový průvodce o daních ze životního pojištění (odpočet, dodanění)**
- Kde: nová stránka /pruvodce/zivotni-pojisteni-a-dane (viz sekce 2, návrh 1).
- Data (MM): životní pojištění daně 290 (−66 %), sleva na dani 170 (+75 %), odpočet daně 140 (−21 %), investiční životní pojištění daně 130 (+114 %), životní pojištění a daně 120, rizikové životní pojištění daně 90, zrušení životního pojištění dodanění 50 (+225 %), vrácení daně 30. Je to největší informační klastr, který sedí k tématům webu (zrušení → dodanění). MM obtížnost u „zrušení… daně" 28, u „dodanění" 45.
- Podmínka: **bez ověřeného primárního zdroje nepsat** (zákon o daních z příjmů + web Finanční správy). Stránka MF z roku 2018 je zastaralá; částky a podmínky odpočtu jsem neověřoval a do textu žádná čísla neposílám. Pozor na finanční pravidla: žádné „ušetříte", žádná jména pojišťoven; popsat, co se obecně posuzuje a kde si podmínky ověřit.
- Konkurence ve výsledcích (WebSearch 15. 12.): weby pojišťoven a srovnávač finemia.cz; neutrální sourced průvodce tam chybí.
- Priorita: **vysoká** (objem), ale spuštění podmíněno zdrojem.

**4. Seznam Webmaster a Bing Webmaster Tools (+ IndexNow)**
- Kde: mimo web (účty Michala), v HTML homepage není žádný verifikační meta tag pro Bing/Seznam; zda je doména ověřená jinak (DNS) nevím.
- Proč: v ČR se hledá i přes Seznam a Bing; ve vyhledávačích mimo Google nemáme žádná data, dokonce ani nevíme, zda jsme indexovaní. Pro Google už property existuje.
- Fix: založit/ověřit property (DNS), odeslat sitemap.xml, případně zapnout IndexNow. Nic jsem nezaložil.
- Priorita: **vysoká** (15 minut práce, nulové riziko; „vysoká" hlavně proto, že je to levné – efekt nemám změřený).

### Střední

**5. Nový průvodce „Odkupné ze životního pojištění: kolik dostanete při zrušení"**
- Kde: /pruvodce/odkupne-zivotni-pojisteni (nový).
- Data (MM): zrušení životního pojištění vrácení peněz 160 (−65 %), odkupné životní pojištění 120 (+71 %), odkupné 60 (nejednoznačné slovo), životní pojištění odkupné 10; „odkupná hodnota" a „hodnota životního pojištění" bez objemu. Jak GSC (bod 1) ukazuje, lidé na stránku Výpověď přicházejí s otázkou na peníze.
- Fix: samostatný průvodce o tom, co odkupné je, proč bývá v prvních letech nízké a kde ho zjistit (písemná žádost; lhůta § 2842), s odkazem z článku Výpověď (a naopak). Aby nevznikla kanibalizace: Výpověď = jak a kdy ukončit, Odkupné = kolik se vrací. Opět bez čísel, která nemám ze zdroje.
- Priorita: **střední**.

**6. Nový průvodce „Stupně invalidity: co znamenají a co s tím ve smlouvě"**
- Kde: /pruvodce/stupne-invalidity (nový).
- Data (MM): invalidita 1. stupně 610 (a bez tečky 510), stupně invalidity 570 (−25 %), invalidita 3. stupně 480 (460), invalidita 2. stupně 330, pojištění invalidity 100 (50), invalidní důchod výše 80. MM obtížnost je vysoká: 75 u „invalidita 1/2. stupně", 90 u „stupně invalidity", 48–58 u „invalidita 3. stupně"; na SERPu jsou featured snippety.
- Konkurence (WebSearch 15. 12.): ipzs.gov.cz, zakonyprolidi.cz (vyhláška 359/2009 Sb.), poradenské weby; státní zdroje dominují. Naše výhoda: propojení s tím, co smlouva kryje (bod 3 z „7 věcí" na homepage) a už používané zdroje ČSSZ.
- Riziko: při vysoké obtížnosti na novou doménu čekat výsledky měsíce; tohle je spíš dlouhodobá investice než rychlý zisk. Bez cen a bez názvů pojišťoven.
- Priorita: **střední**.

**7. Nový průvodce „Životní pojištění a hypotéka (včetně pojištění schopnosti splácet)"**
- Kde: /pruvodce/zivotni-pojisteni-a-hypoteka (nový).
- Data (MM): životní pojištění hypotéka 190 (+105 %), pojištění schopnosti splácet 380 (−21 %; 50 bez diakritiky), pojištění schopnosti splácet hypotéku 130, životní pojištění k hypotéce 20 (+229 %). SERP (WebSearch 15. 12.): poradenské weby, banky a pojišťovny.
- Fix: neutrální vysvětlení rozdílu mezi životním pojištěním a pojištěním schopnosti splácet, jak zjistit, co hypoteční smlouva po pojištění chce (otázky k bance), v článku odkaz na kontrolu. Navázat na bod 7 homepage a na článek Kontrola. Bez doporučení produktu.
- Priorita: **střední**.

**8. Rozcestník /pruvodce: přidat úvodní text s definicemi**
- Kde: /pruvodce. Dnes je to hlavně seznam karet (2 zobrazení, poz. 52, GSC).
- Proč: „co je životní pojištění" 130 (−25 %), rizikové životní pojištění 130 (−22 %), životní pojištění se spořením 200, „životní pojištění" 4000 (−27 %) (MM) – rozcestník může být jediná stránka, která tyto obecné pojmy pokryje a rozdistribuuje do podstránek.
- Fix: 150–250 slov nad kartami: co je životní pojištění (rizika, rizikové/investiční/kapitálové) podle MF/ČNB, 3–4 odkazy do článků. Zachovat BreadcrumbList/ItemList. Ne „nejlepší" ani „srovnání".
- Priorita: **střední**.

**9. Nový průvodce „Rizikové a investiční životní pojištění: v čem se liší"**
- Kde: /pruvodce/rizikove-a-investicni-zivotni-pojisteni (nový), může se pro začátek sloučit s bodem 8.
- Data (MM): rizikové životní pojištění 130 (50 bez diakritiky), životní pojištění se spořením 200, co je životní pojištění 130, investiční životní pojištění nevýhody 60, životní pojištění s investiční složkou 30. „Vyplatí se životní pojištění" 70 (+52 %).
- Priorita: **střední**. Pozor na hranici: „srovnání" a „nejlepší" (MM: nejlepší životní pojištění 240, srovnání životní pojištění 160) jsou nákupní záměr – nepsat.

**10. Důvěryhodnost autora (YMYL) a schema autora**
- Kde: JSON-LD ve třech článcích, /zdroje.html nebo nová stránka.
- Stav (živý web 15. 12.): autor v Article schema je teď `{"@type":"Organization","name":"Finkontrolka.cz","url":"https://finkontrolka.cz/"}` – bez @id a s jiným názvem než Organization na homepage („Finkontrolka"); viditelný podpis „Michal Pelech" zmizel. Article schema nemá `citation` (doporučoval jsem 9. 12.).
- Fix: v autorovi použít odkaz na stejnou entitu z homepage (@id Organization) a sjednotit název; do Article přidat `citation` se zdroji, které článek už cituje (ČNB, MF, ČSSZ, zákon); na /zdroje.html nebo na nové stránce „Jak Finkontrolka vzniká" popsat redakční zásady (kdo píše, jak se ověřují zdroje, datum kontroly, že nejde o poradenství). Pro finanční téma (YMYL) jde o signál důvěry pro Google i pro AI odpovědi; efekt neumím změřit.
- Priorita: **střední**.

**11. Off-page: katalogy a komunity (jen návrh, nic jsem nezakládal)**
- Odkud: WebSearch 15. 12. (nejde o MM data); podmínky u jednotlivých katalogů je třeba ověřit při registraci.
  - **Launchbox** (launchbox.cz/pridat) – formulář „Přidat produkt", podmínky: živý produkt s vazbou na Česko, e-mail se používá jen k vyřízení.
  - **CzechLaunch** (czechlaunch.cz/launch) – launch českého projektu.
  - **ShowAI.cz** – katalog českých AI projektů („Přidat projekt").
  - **CTIT** (ctit.cz) – seznam českých FinTech firem, má záložku Insurtech; přidání přes kontakt na ně.
  - **Reddit r/czpersonalfinance** a obdobné komunity – nejdřív přečíst pravidla o propagaci; spíš odpovídat věcně a odkazovat na konkrétní průvodce, když to pravidla dovolí. Nepůsobit jako reklama.
- Pozor: používat adresu hello@finkontrolka.cz a Finkontrolka texty, nic ze zdrojů nebo účtů pro jiné Michalovy projekty (Finkontrolka se nemíchá s jinými weby). Registrace jen s Michalovým souhlasem.
- Co z toho čekat: zpětné odkazy a první zmínky pro AI/vyhledávače; hodnotu odkazů z těchto katalogů neznám.
- Priorita: **střední**.

**12. Rozhodnutí: „výpověď životního pojištění vzor"**
- Data (MM): výpověď životního pojištění vzor 110 (−50 %), bez diakritiky 10; obtížnost 58, na SERPu placené výsledky a obrázky. Na SERPu (WebSearch 15. 12.) dominují stránky ke stažení vzoru (PDF/Word).
- Poznámka: článek Výpověď záměrně vzor nemá (copywriter ho nechtěl dávat jako poradenství). Je to rozhodnutí produktu: buď nechat, nebo přidat sekci „Co musí výpověď obsahovat" (údaje, forma, doručení – opět ze zdroje) bez stažitelné šablony. Pokud ano, přidat jen do bodu 1/5.
- Priorita: **střední** (k rozhodnutí Michala).

**13. Interní prolinkování nových stránek**
- Kde: homepage sekce „7 věcí" a karty; konce článků „Další průvodce".
- Fix: s každým novým průvodcem přidat odkaz z příslušného bodu na homepage (invalidita → bod 3, hypotéka → bod 7, atd.), z rozcestníku a z 1–2 souvisejících článků. Všech 7 URL v sitemapě má lastmod 2026-12-09 – po změnách článků lastmod aktualizovat jen, pokud se obsah opravdu změnil.
- Priorita: **střední** (provádí se při vydání každého průvodce).

**14. Záměr „kalkulačka" (580 / 300 / 160)**
- Data (MM): životní pojištění kalkulačka 580 (+11 %), kalkulačka životní pojištění 300, životní a úrazové pojištění kalkulačka 160; kolik stojí životní pojištění 210, cena 230. SERP (WebSearch 15. 12.): kalkulačky pojišťoven a srovnávačů.
- Poznámka: Finkontrolka není kalkulačka ceny, ale kontrola smlouvy. Rozhodnutí produktu: buď nepokrývat, nebo napsat „Kolik životního pojištění potřebuješ – jak se počítá minimum a optimum" (odkaz na /zdroje.html, kde už výpočet je), ne s cenami. Ceny a „nejlepší" nepsat.
- Priorita: **střední** (jen po rozhodnutí).

### Nízká

**15. FAQ „Vyplatí se životní pojištění?"** do článku Kontrola – MM 70 (+52 %). Odpověď bez slibů („záleží na tom, co chcete pojistit a co už máte kryté"), kroky z článku. Priorita: nízká.

**16. AEO – co je a není potřeba**
- Robots a AI crawlery (živý web 15. 12.): robots.txt `User-agent: * / Allow: / / Disallow: /api/ / Disallow: /kontrola$`; GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Applebot, Bingbot, CCBot, Bytespider, SeznamBot i Googlebot dostávají 200 na / i na článek, žádné X-Robots/content-signal hlavičky. Google-Extended je jen robots token a není zakázán. **Nic opravovat.**
- /llms.txt, /llms-full.txt, /ai.txt, /rss.xml, /feed.xml jsou 404. Nemám doklad, že velké vyhledávače llms.txt využívají – je levné přidat, ale efekt neočekávám. Priorita: nízká.
- Co je pro AI odpovědi důležité a už máme: „Ve zkratce" nahoře, FAQPage, DefinedTermSet. MM u klíčových dotazů ukazuje featured snippety (zrušení životního pojištění, výpověď životního pojištění, invalidita). Do nových průvodců dát odpověď do prvního odstavce a otázky formulovat doslova jako v GSC.
- Slovníček pojmů je pořád jen sekce na homepage (z plánu 9. 12.); samostatná stránka s kotvami by dávala AI i lidem přímější odkaz. Priorita: nízká.

**17. Otevřené drobnosti z 9. 12.**
- Věta „Služba je ve zkušebním provozu." stále chybí v článku Kontrola (v ostatních článcích je). Priorita: nízká.
- http://www.finkontrolka.cz/ → 2 přesměrování (http→https www→apex). Doporučuji jedno (nízká).
- Breadcrumb schema: pozice 2 „Průvodce" i pozice 3 „Životní pojištění" mají stejné item URL (https://finkontrolka.cz/pruvodce), viditelná navigace to odpovídá. Není to chyba; do doby, než bude samostatná kategorie, lze u pozice 3 vynechat `item`. Pozn.: GSC u drobečkové navigace píše „Položka bez názvu" – verdikt je PASS, jde o označení kontejneru, ne o chybu. (Nízká.)
- /zdroje.html/ s lomítkem dává 404 (u ostatních už 301). Velmi nízká.
- og:image:alt je jen na home/zdroje/soukromi, ne v /pruvodce a článcích. Nízká.

**18. Co nepsat / neřešit**
- Dotazy s názvem pojišťovny (v MM stovky hledání měsíčně) – pravidlo „žádná jména pojišťoven".
- „nejlepší životní pojištění" 240, „srovnání životního pojištění" 160 (MM) – nákupní záměr.
- Životní pojištění pro dítě (MM 160 v návrzích) – nástroj je pro dospělého, nepasuje.
- Testové dotazy (např. „životní pojištění zaniká také smrtí" 180, „z životního pojištění může být odkupné vyplaceno pouze" 230 – MM; v GSC 1 zobrazení u článku Výpověď) – podle formulace jde pravděpodobně o testové otázky, nízký záměr.

---

## 2. Návrhy nového obsahu (jen s objemy z MM; CZ, měsíčně)

| # | Téma / návrh H1 | Navržená URL | Hlavní dotazy (MM objem, yoy) | Poznámka |
|---|---|---|---|---|
| 1 | Životní pojištění a daně: odpočet a dodanění | /pruvodce/zivotni-pojisteni-a-dane | daně 290 (−66 %), sleva na dani 170 (+75 %), odpočet daně 140 (−21 %), investiční ŽP daně 130 (+114 %), rizikové ŽP daně 90, dodanění při zrušení 50 (+225 %) | Nejdřív ověřit zákon + Finanční správu; žádné „ušetříte" |
| 2 | Odkupné ze životního pojištění: kolik se vrací | /pruvodce/odkupne-zivotni-pojisteni | zrušení ŽP vrácení peněz 160 (−65 %), odkupné životní pojištění 120 (+71 %), odkupné 60 | Navázat na článek Výpověď; § 2842 |
| 3 | Stupně invalidity a životní pojištění | /pruvodce/stupne-invalidity | invalidita 1. stupně 610, stupně invalidity 570 (−25 %), 3. stupně 480, 2. stupně 330, pojištění invalidity 100, invalidní důchod výše 80 | Obtížnost MM 48–90; zdroje ČSSZ a vyhláška 359/2009 Sb. |
| 4 | Životní pojištění a hypotéka | /pruvodce/zivotni-pojisteni-a-hypoteka | životní pojištění hypotéka 190 (+105 %), pojištění schopnosti splácet 380 (−21 %), … hypotéku 130, k hypotéce 20 (+229 %) | Bez doporučení produktu |
| 5 | Rizikové a investiční životní pojištění: v čem se liší | /pruvodce/rizikove-a-investicni-zivotni-pojisteni | rizikové ŽP 130, se spořením 200, co je ŽP 130, co je investiční ŽP 70 (+155 %), nevýhody 60 (+74 %) | Nepsat „nejlepší" / srovnání |
| 6 | Úvod rozcestníku /pruvodce | /pruvodce (úprava) | životní pojištění 4000 (−27 %), co je ŽP 130 | Viz bod 8 |
| 7 | (po rozhodnutí) Kolik životního pojištění potřebuješ | /pruvodce/kolik-zivotniho-pojisteni-potrebuji | kalkulačka 580 (+11 %), kalkulačka ŽP 300, životní a úrazové kalkulačka 160 | Product decision, bez cen |
| 8 | (po rozhodnutí) Výpověď – co musí obsahovat | úprava článku Výpověď | výpověď životního pojištění vzor 110 (−50 %) | Bez stažitelné šablony |

Součty objemů přes varianty nepočítám – varianty se překrývají (stejní hledající).

## 3. Doporučené pořadí

1. Body 1 a 2 (úpravy dvou existujících článků – hotové za pár hodin, zobrazení už jsou).
2. Bod 4 (Seznam/Bing, 15 minut).
3. Nový průvodce Daně (po ověření zdroje) a Odkupné.
4. Stupně invalidity, hypotéka, rizikové × investiční + úvod rozcestníku.
5. Schema/autor, redakční zásady, katalogy (po Michalově souhlasu).
6. Za 3–4 týdny znovu GSC: pozice a zobrazení u upravených článků, počet dotazů, první kliky.

Poznámka k datům: GSC data jsou od 9. 12. (14.–15. 12. neúplné); MM yoy hodnoty kolísají; WebSearch výsledky 15. 12. nejsou měření pozic.
