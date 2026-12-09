# SEO / AEO kontrola 3 článků pro finkontrolka.cz — 9. 12. 2026

Kontrolované soubory (neměněny):
- `/workspace/finkontrolka/clanky/kontrola-zivotniho-pojisteni.md`
- `/workspace/finkontrolka/clanky/investicni-zivotni-pojisteni.md`
- `/workspace/finkontrolka/clanky/vypoved-zivotniho-pojisteni.md`

Podklady: živá homepage a /zdroje.html stažené 9. 12. 2026 (uloženo v `/workspace/finkontrolka/clanky/seo-review-data/`), objemy z Marketing Mineru z auditu 9. 12. 2026 (`/workspace/finkontrolka-audit-2026-12-09/mm-volumes.json`), zdrojové stránky MF, ČSSZ, ČNB a zakonyprolidi.cz stažené 9. 12. 2026 (curl, HTTP 200, obsah odpovídá oficiálním stránkám).

## Souhrn

| Článek | Verdikt | Hlavní důvod |
| --- | --- | --- |
| Kontrola životního pojištění | **drobné úpravy** (ale před nasazením vyřešit kanibalizaci s homepage) | Stejná hlavní fráze jako title homepage, 7 bodů a ukázka výsledku převzaté z homepage, žádné odkazy na další dva články |
| Investiční životní pojištění | **drobné úpravy** | Title bez značky (se značkou 63 znaků), chybí odkaz na /zdroje.html |
| Výpověď životního pojištění | **drobné úpravy** | Přesná fráze chybí v prvním odstavci i v H2, 864 slov (brief 900–1 400), nepřesnost u § 2808 odst. 3, chybí odkaz na článek o kontrole |

Žádné číslo v článcích neodporuje svému zdroji. Našel jsem jednu formulační nepřesnost u lhůty pro odstoupení (článek 3) a jednu vnitřní nesrovnalost 65 vs. 67 let (článek 1). Porušení pravidel značky (názvy pojišťoven, sliby úspor, zdravotní tvrzení, tykání) jsem nenašel.

Technický stav webu (živě, 9. 12. 2026): robots.txt má `Disallow: /kontrola$` (opraveno). Sitemap obsahuje jen `/`, `/soukromi.html`, `/zdroje.html`. Všechny tři plánované URL článků vracejí 404 (zatím nenasazeno). `/kontrola` vrací 200 s canonical na homepage.

---

## 1. Kontrola životního pojištění (`/kontrola-zivotniho-pojisteni`)

**Verdikt: drobné úpravy.** Text je kvalitní, zdroje sedí. Před nasazením ale potřebuje odlišení od homepage (viz sekce Kanibalizace).

Kontrola podle briefu:
- Title: „Kontrola životního pojištění v 7 bodech | Finkontrolka“ = **54 znaků** ✔, fráze na začátku.
- Meta: „Jak zkontrolovat smlouvu životního pojištění v 7 bodech: rizika, pojistné částky, invalidita, výluky. Anonymní orientační kontrola zdarma.“ = **138 znaků** ✔. Přesná fráze „kontrola životního pojištění“ v meta není, je tam slovesný tvar „zkontrolovat“.
- H1: „Kontrola životního pojištění: stačí vám smlouva, kterou máte?“ ✔ fráze na začátku (61 znaků, u H1 to nevadí).
- První odstavec: jedna věta, přímá definice, začíná frází ✔.
- H2: žádné H2 neobsahuje přesnou frázi „kontrola životního pojištění“ (nejblíž „Na co se dívat: 7 bodů kontroly“).
- Struktura H1 → H2 → H3 (7 bodů, FAQ) ✔.
- CTA na nástroj nahoře i dole ✔. Odkaz na /zdroje.html ✔.
- FAQ 6 otázek ✔, „Aktualizováno: 9. 12. 2026“ ✔, 1 367 slov ✔.
- Odkazy na další dva články: **žádné**.

Ověření zdrojů (staženo 9. 12. 2026):
1. MF „Tipy a návody – pojištění“: „Doporučená optimální pojistná částka pro případ smrti činí 3násobek ročního příjmu pojištěného.“ → **sedí**.
2. ČSSZ „Invalidní důchody podrobně“: I. stupeň 35–49 %, II. 50–69 %, III. 70 % a více; procentní výměra II. stupně = polovina, I. stupně = třetina výměry III. stupně → **sedí**.
3. ČSSZ „Důchodová reforma“: „narozených po roce 1988 činí 67 let“ → **sedí**.
4. ČNB upozornění k výlukám: výluky často zahrnují onemocnění existující při vstupu do pojištění, vztahují se i na neuvedená onemocnění; povinnost pravdivých a úplných údajů → **sedí**. § 2808 a § 2809 občanského zákoníku: odstoupení pojistitele při porušení povinnosti pravdivých sdělení, odmítnutí plnění → **sedí**.
5. Ukázka výsledku vs. živá homepage: 230 000 / 250 000 / 1 000 000 Kč, chybí 20 000 Kč, 766 669 Kč, 24 878 Kč měsíčně, 4,3 mil. Kč, „minimum půl roku příjmu, optimum dva roky příjmu“ → **sedí**. Homepage minimum u invalidity neuvádí, článek správně píše „ukázka neuvádí“.
6. ČNB „Deset věcí“: flotilové pojištění, pojištěný není smluvní stranou → **sedí**.

Opravy:
1. **Kanibalizace s homepage (střední):** změnit title a H1 na průvodcovský záměr. Návrh title: **„Jak zkontrolovat životní pojištění v 7 bodech | Finkontrolka“** (60 znaků). Návrh H1: **„Jak zkontrolovat životní pojištění: stačí vám smlouva, kterou máte?“** (stávající H1 se změnou „Kontrola“ → „Jak zkontrolovat“, 67 znaků). Detail v sekci Kanibalizace.
2. **H2 s hlavní frází (nízká):** první H2 „Kdy smlouvu zkontrolovat“ → **„Kdy zkontrolovat životní pojištění“**.
3. **Meta (nízká):** začít přesnou frází: **„Kontrola životního pojištění krok za krokem: 7 bodů, podle kterých poznáte, jestli vám stačí rizika, pojistné částky a výluky.“** (pokud se přijme bod 1, použít: **„Jak zkontrolovat životní pojištění krok za krokem: 7 bodů pro rizika, pojistné částky, invaliditu a výluky. Orientační kontrola zdarma.“**)
4. **Vnitřní odkazy (střední):** doplnit odkazy na oba další články, např. v bodě 5 nebo u výsledku: „Pokud má smlouva investiční složku, přečtěte si [Investiční životní pojištění](/investicni-zivotni-pojisteni).“ a do závěru nebo FAQ „Nahrazuje kontrola finančního poradce?“: „Než smlouvu ukončíte, projděte si [Výpověď životního pojištění](/vypoved-zivotniho-pojisteni).“
5. **Duplicitní bloky s homepage (střední):** sekce „Jak kontrola probíhá“ (5 kroků) a „Co ve výsledku uvidíte“ s tabulkou ukázky jsou převzaté z homepage. Zkrátit je na 2–3 věty + odkaz na homepage (#jak-to-funguje). FAQ „Co když AI smlouvu přečte špatně?“ a „Nahrazuje kontrola finančního poradce?“ jsou i na homepage; v článku je nahradit otázkami s průvodcovským záměrem, např. **„Jak často mám smlouvu životního pojištění kontrolovat?“** a **„Kde najdu ve smlouvě výluky a čekací doby?“** (odpovědi složit jen z toho, co už článek říká).
6. **65 vs. 67 let (nízká, konzistence):** bod 4 uvádí důchodový věk 67 let pro narozené po roce 1988 (ČSSZ), ukázka výsledku níže mluví o „plné náhradě příjmu do 65 let“. /zdroje.html vysvětluje, že nástroj počítá s 65 lety. Doplnit za větu s ukázkou: „Nástroj počítá s důchodovým věkem 65 let, i když ho mladší ročníky mají vyšší ([Zdroje a metodika](https://finkontrolka.cz/zdroje.html)).“
7. **Otevřené otázky Copywritera (pro Michala):** ukázková domácnost – homepage ji označuje jen „Ukázka výsledku pro jednu domácnost“, výslovně „smyšlená“ tam není; potvrdit. PDF report – ve zdrojáku je tlačítko „Stáhnout report (PDF)“; upozornění na investiční složku je ve zdrojáku také. Zda jsou v produkci, ověří Michal/Alfréd.

---

## 2. Investiční životní pojištění (`/investicni-zivotni-pojisteni`)

**Verdikt: drobné úpravy.** Nejsilnější téma (Marketing Miner CZ: 280 hledání měsíčně).

Kontrola podle briefu:
- Title: „Investiční životní pojištění: poplatky a odkupné“ = **48 znaků**, se „ | Finkontrolka“ **63 znaků** ✘ (nad 60).
- Meta: 140 znaků ✔, fráze ✔.
- H1: „Investiční životní pojištění: jak funguje a na co se ptát“ ✔.
- První odstavec: jedna věta, přímá definice, začíná frází ✔ (36 slov, na hranici „krátkého“ odstavce, ale v pořádku).
- H2 s frází: „Co je investiční životní pojištění“, „Jak investiční životní pojištění zkontrolovat“ ✔.
- CTA nahoře i dole ✔. Odkazy na článek o kontrole a o výpovědi ✔. Odkaz na /zdroje.html: **chybí**.
- FAQ 6 ✔, „Aktualizováno“ ✔, 1 125 slov ✔.

Ověření zdrojů:
1. MF „Pojištění – život a zdraví“: investiční ŽP mezi druhy vedle kapitálového a pojištění pro případ dožití; u IŽP se při dožití částka odvíjí od stavu podílového účtu, případného garantovaného minimálního zhodnocení, ve smlouvě není explicitně uvedena → **sedí**.
2. MF „Tipy a návody – pojištění“: počáteční náklady a finanční ztráta při kratším trvání; „Nemusí být garantována výše zhodnocení“; „při předčasném zrušení smlouvy může být vyplaceno méně než je hodnota individuálního účtu“; rizikové ŽP bez spořicí složky, při ukončení žádné plnění → **sedí**.
3. ČNB upozornění k IŽP: opakující se stížnosti; zpravidla dlouhodobý produkt, i kratší s jednorázovým pojistným; „např. 30 a více let“; „se nejedná o spořící produkt“; „riziko případných ztrát z investice nenese pojišťovna, ale pojistník“; modelace „nikoli právně závazné“ → **sedí**.
4. ČNB PRIIPs: „stručný (max. třístránkový) dokument“, rizikový a výnosový profil, náklady; týká se „pojistných produktů s investiční složkou“ → **sedí**. Zkratka „KID“ se na stránce nevyskytuje (0 výskytů).
5. § 2842: běžné pojistné nejméně za dva roky, smlouva nevylučuje; splatnost do tří měsíců; výplatou zaniká; odst. 2 sdělení výše do jednoho měsíce včetně výpočtu → **sedí**.

Opravy:
1. **Title se značkou (střední):** **„Investiční životní pojištění: poplatky | Finkontrolka“** (53 znaků). Alternativa: **„Investiční životní pojištění: jak funguje | Finkontrolka“** (56 znaků) – líp ladí s H1. Odkupné zůstane v meta a v H2 „Odkupné: kolik dostanete při předčasném ukončení“.
2. **Odkaz na /zdroje.html (nízká):** v sekci „Jak investiční životní pojištění zkontrolovat“ doplnit odkaz na [Zdroje a metodika](https://finkontrolka.cz/zdroje.html).
3. **KID (nízká):** nepřidávat, pokud to Michal nechce; ČNB na ověřené stránce zkratku nepoužívá.
4. **Poslední FAQ (nízká, do budoucna):** až nástroj začne hodnotit investiční část, upravit „Zkontroluje Finkontrolka i investiční část?“.

---

## 3. Výpověď životního pojištění (`/vypoved-zivotniho-pojisteni`)

**Verdikt: drobné úpravy.**

Kontrola podle briefu:
- Title: „Výpověď životního pojištění: lhůty a odkupné | Finkontrolka“ = **59 znaků** ✔.
- Meta: 129 znaků ✔, fráze ✔.
- H1: „Výpověď životního pojištění: co zkontrolovat, než smlouvu ukončíte“ ✔.
- První odstavec: jedna věta s přímou odpovědí (lhůta podle § 2807) ✔, ale **přesná fráze „výpověď životního pojištění“ tam není** (je „Životní pojištění … můžete vypovědět“).
- H2: žádné H2 neobsahuje přesnou frázi („Odkupné při výpovědi“, „Co ve výpovědi uvést“).
- CTA nahoře i dole ✔. Odkaz na článek o investičním ŽP ✔. Odkaz na článek o kontrole a na /zdroje.html: **chybí**.
- FAQ 5 ✔, „Aktualizováno“ ✔.
- Rozsah **864 slov**, brief 900–1 400 ✘ (Copywriter uvádí záměrně kratší).

Ověření zdrojů (zakonyprolidi.cz, konsolidované znění, kotvy `id="pXXXX"` existují u všech citovaných paragrafů):
1. § 2807: výpověď ke konci pojistného období; doručena později než šest týdnů předem → konec následujícího období; výpověď životního pojištění pojistitelem → nepřihlíží se → **sedí**.
2. § 2805: a) osmidenní výpovědní doba do dvou měsíců od uzavření; b) měsíční výpovědní doba do tří měsíců od oznámení pojistné události, u životního pojištění se k výpovědi pojistitele nepřihlíží → **sedí**.
3. § 2808 odst. 3: u životních pojištění odstoupení do třiceti dnů „ode dne, kdy obdržel sdělení o uzavření obchodu na dálku, nebo ode dne, kdy mu byly sděleny pojistné podmínky, pokud k tomuto sdělení dojde na jeho žádost po uzavření smlouvy; to platí i v případě, kdy byla smlouva uzavřena jinak než formou obchodu na dálku.“ → **30 dnů sedí, ale článek zjednodušuje počátek lhůty** (viz oprava 3).
4. § 2783 odst. 2: není-li pojistné období ujednáno, považuje se za roční → **sedí**. § 2802: dohoda o zániku musí obsahovat, jak se strany vyrovnají → **sedí**. § 2804: upomínka, dodatečná lhůta nejméně jeden měsíc → **sedí**.
5. § 2838 (pododdíl Životní pojištění): změna na pojištění se sníženou pojistnou částkou → **sedí**. § 2842, § 2843 (odkupné jen při výslovném ujednání u pojištění pro případ smrti na přesně určenou dobu) → **sedí**.
6. ČNB „Deset věcí“: předčasné ukončení „velmi nevýhodné“, poplatky, nová smlouva, nové posouzení zdravotního stavu; negativní dopady zrušení v záznamu z jednání; „ČNB uzavíráním pojistných smluv nikoho nepověřuje“; daňové dopady → **sedí**.

Opravy:
1. **Fráze v prvním odstavci (střední):** nahradit úvodní větu: **„Výpověď životního pojištění s běžným pojistným platí ke konci pojistného období, a pokud ji pojišťovna dostane později než šest týdnů před jeho koncem, pojištění skončí až na konci následujícího období ([§ 2807 občanského zákoníku](https://www.zakonyprolidi.cz/cs/2012-89#p2807)).“**
2. **Fráze v H2 (nízká):** H2 „Jak životní pojištění skončí: lhůty podle zákona“ → **„Výpověď životního pojištění a další způsoby ukončení: lhůty podle zákona“**.
3. **Přesnost § 2808 odst. 3 (střední, obsah):** v tabulce nahradit „do 30 dnů ode dne, kdy jste dostali sdělení o uzavření smlouvy“ → **„do 30 dnů ode dne, kdy jste dostali sdělení o uzavření obchodu na dálku, nebo ode dne, kdy vám byly sděleny pojistné podmínky (pokud jste o ně požádali až po uzavření smlouvy)“**. Stejně upravit FAQ „Můžu smlouvu zrušit hned po podpisu?“. Doporučení Copywritera na kontrolu právníkem zůstává.
4. **Vnitřní odkazy (střední):** v sekci „Co ve smlouvě zkontrolovat“ doplnit: „Jestli vám stávající smlouva stačí, zjistíte podle průvodce [Kontrola životního pojištění](/kontrola-zivotniho-pojisteni) nebo přímo v nástroji.“
5. **Zdroj u rizikového pojištění (nízká):** tvrzení „U rizikového pojištění se při ukončení nic nevyplácí“ nemá v textu odkaz, i když MF je v seznamu zdrojů. Doplnit odkaz na [MF: Tipy a návody – pojištění](https://financnigramotnost.gov.cz/cs/tipy-navody/tipy-a-navody-financni-vzdelavani/pojisteni).
6. **Rozsah (nízká):** 864 slov. Nedoplňovat vatu; stačí krátká podsekce **„Výpověď, nebo odstoupení?“** (rozdíl: výpověď ukončuje do budoucna ke konci období, odstoupení ruší smlouvu od počátku) sestavená z § 2805, § 2807 a § 2808, které už článek cituje. Tím se pokryje i hledání typu „odstoupení od životního pojištění“.

---

## Kanibalizace

**Riziko: střední až vysoké mezi homepage a článkem 1, nízké mezi články navzájem.**

- Homepage: title „Kontrola životního pojištění online, anonymně | Finkontrolka“, meta „Nahrajte smlouvu životního pojištění a zjistěte…“, H1 „Zjistěte, jestli vám životní pojištění opravdu stačí“, sekce „Průvodce“ = „Na co se u životního pojištění dívat“ se 7 body.
- Článek 1: title „Kontrola životního pojištění v 7 bodech | Finkontrolka“, stejných 7 bodů (téměř stejné nadpisy), stejná ukázka výsledku, stejný popis průběhu, 2 stejné FAQ. Podíl společných 6slovných úseků článku 1 s homepage: 10,3 % (článek 2: 0,4 %, článek 3: 1,2 %). Mezi články 2 a 3: 4,8 % / 6,3 % (společné téma odkupné, ale jiné hlavní fráze).
- Marketing Miner pro „kontrola životního pojištění“ objem nevrátil, takže nejde o boj o velký objem. Jde hlavně o to, aby Google u nové domény nezaměňoval stránky a aby článek nepřetahoval homepage, která je cílem pro nástroj.

Doporučení:
1. **Rozdělit záměr:** homepage = nástroj (nahrát smlouvu, výsledek). Článek 1 = průvodce (jak si smlouvu projít sám, na co se dívat).
2. **Title článku 1:** „Jak zkontrolovat životní pojištění v 7 bodech | Finkontrolka“ (60 znaků). **H1:** „Jak zkontrolovat životní pojištění: stačí vám smlouva, kterou máte?“.
3. **URL:** nechat `/kontrola-zivotniho-pojisteni`. Není nasazená, ale fráze v URL neškodí a změna URL by později znamenala přesměrování. Pokud by se měnila, pak na `/jak-zkontrolovat-zivotni-pojisteni` – jen před nasazením.
4. **Canonical:** každá stránka sama na sebe. Článek nikdy nekanonizovat na homepage.
5. **Omezit duplicitu:** v článku 1 zkrátit „Jak kontrola probíhá“ a ukázku výsledku, nahradit duplicitní FAQ (viz článek 1, oprava 5). 7 bodů v článku rozvést do hloubky se zdroji (MF, ČSSZ, ČNB), homepage je nechá krátké.
6. **Prolinkování:** z homepage sekce „Průvodce“ (a z navigace „Průvodce“, případně z patičky) odkaz na článek 1 s kotvou „Jak zkontrolovat životní pojištění krok za krokem“, z článku 1 CTA na nástroj `/#nahrat`. Vzájemné odkazy mezi třemi články (článek 1 zatím neodkazuje na žádný, článek 3 neodkazuje na článek 1).
7. **Po nasazení:** přidat 3 URL do sitemap.xml. Sledovat v GSC, která stránka se zobrazuje na dotazy s „kontrola životního pojištění“; pokud se budou střídat, posílit odlišení.

---

## FAQ a AEO

- Všechny FAQ odpovědi jsou samostatné a krátké, začínají odpovědí (Ano/Ne/lhůta) ✔.
- Článek 1: 2 ze 6 FAQ duplikuje homepage.
- Článek 2: FAQ „Zkontroluje Finkontrolka i investiční část?“ je dobré pro AEO, jasně říká, co nástroj nedělá.
- Článek 3: FAQ pokrývá lhůtu, zrušení po podpisu, vrácení peněz, starou vs. novou smlouvu ✔.
- Strukturovaná data: FAQPage Google od roku 2023 zobrazuje jen u autoritativních webů o zdraví a státní správě, takže rich snippet nečekat. Pro AI odpovědi pomáhá hlavně viditelný text FAQ a jasné nadpisy. FAQPage lze přidat, pokud přesně odpovídá viditelnému FAQ.

### Návrh JSON-LD (osnova, příklad pro článek 2)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": "https://finkontrolka.cz/investicni-zivotni-pojisteni#article",
      "headline": "Investiční životní pojištění: jak funguje a na co se ptát",
      "description": "Jak funguje investiční životní pojištění, jak se platba dělí na rizika, poplatky a investice, jak se ptát na odkupné a na co upozorňuje ČNB.",
      "inLanguage": "cs",
      "datePublished": "2026-12-09",
      "dateModified": "2026-12-09",
      "author": {
        "@type": "Organization",
        "name": "Finkontrolka",
        "legalName": "SuperWP, s.r.o.",
        "url": "https://finkontrolka.cz/"
      },
      "publisher": {
        "@type": "Organization",
        "name": "Finkontrolka",
        "legalName": "SuperWP, s.r.o.",
        "url": "https://finkontrolka.cz/",
        "logo": { "@type": "ImageObject", "url": "https://finkontrolka.cz/og-image.png" }
      },
      "image": "https://finkontrolka.cz/og-image.png",
      "mainEntityOfPage": "https://finkontrolka.cz/investicni-zivotni-pojisteni",
      "citation": [
        "https://financnigramotnost.gov.cz/cs/pojisteni/zivot-a-zdravi",
        "https://financnigramotnost.gov.cz/cs/tipy-navody/tipy-a-navody-financni-vzdelavani/pojisteni",
        "https://www.cnb.cz/cs/dohled-financni-trh/vykon-dohledu/upozorneni-pro-verejnost/upozorneni-pro-verejnost-k-uzavirani-smluv-investicniho-zivotniho-pojisteni/",
        "https://www.zakonyprolidi.cz/cs/2012-89#p2842"
      ]
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Finkontrolka", "item": "https://finkontrolka.cz/" },
        { "@type": "ListItem", "position": 2, "name": "Investiční životní pojištění", "item": "https://finkontrolka.cz/investicni-zivotni-pojisteni" }
      ]
    },
    {
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "Je investiční životní pojištění spoření?",
          "acceptedAnswer": { "@type": "Answer", "text": "Podle ČNB nejde o spořicí produkt. Peníze se investují a riziko případné ztráty nese pojistník, ne pojišťovna." }
        }
        // … další otázky přesně podle viditelného FAQ
      ]
    }
  ]
}
```

Poznámky: `headline` = H1 stránky, `description` = meta description. `dateModified` měnit jen při skutečné úpravě obsahu, shodně s viditelným „Aktualizováno“. Logo: ověřit, že existuje čtvercové logo; og-image.png je 1200×630. Homepage už má Organization (Finkontrolka, legalName SuperWP, s.r.o., taxID 19382987) – v článcích použít stejné údaje, případně `@id` organizace z homepage. Breadcrumb: web zatím nemá rozcestník průvodců (`/pruvodce` = 404), proto jen 2 úrovně. Pokud vznikne rozcestník, vložit ho jako pozici 2.

---

## Pravidla značky

- Názvy pojišťoven: nenalezeny.
- Sliby úspor / výnosů: nenalezeny. Článek 2 výslovně říká, že výnos garantován být nemusí.
- Zdravotní tvrzení: nenalezena (zdravotní stav se zmiňuje jen jako posuzovaná okolnost při nové smlouvě).
- Výsledek jako orientační: ve všech třech ✔.
- Vykání: ✔.

## Otevřené otázky Copywritera (stav podle kontroly)

1. Ukázková domácnost: homepage ji uvádí jako „Ukázka výsledku pro jednu domácnost“, slovo „smyšlená“ tam není → potvrdí Michal.
2. PDF report a upozornění na investiční složku: ve zdrojáku jsou (tlačítko „Stáhnout report (PDF)“, text „Smlouva obsahuje spořicí nebo investiční složku…“). Produkci jsem neověřoval přes výsledek kontroly.
3. Investiční část: článek 2 správně píše, že ji nástroj jen ohlásí.
4. Lhůty: doporučení na právníka platí; navíc opravit formulaci § 2808 odst. 3 (článek 3, oprava 3).
5. Odkazy na zákon: kotvy paragrafů na zakonyprolidi.cz existují, e-Sbírka jako oficiální znění stačí.
6. KID: na stránce ČNB není → nepřidávat.
