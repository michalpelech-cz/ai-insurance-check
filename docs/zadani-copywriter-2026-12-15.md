# Zadání pro Copywritera: SEO úpravy a dva nové průvodce Finkontrolka (15. 12. 2026)

Zadání navazuje na schválený report `docs/seo-prilezitosti-2026-12-15.md` (Michal schválil postup v doporučeném pořadí) a na zadání z 9. 12. (`docs/seo/zadani-copywriter-2026-12-09.md`). Jde jen o texty; do kódu ani na web nic nevkládejte.

## Pořadí práce a výstupní soubory

| Pořadí | Část | Úkol | Výstupní soubor |
| --- | --- | --- | --- |
| 1 | A | Úprava článku Výpověď | `docs/clanky/vypoved-uprava.md` |
| 2 | B | Úprava článku Investiční životní pojištění | `docs/clanky/investicni-uprava.md` |
| 3 | C | Nový průvodce Životní pojištění a daně | `docs/clanky/zivotni-pojisteni-a-dane.md` |
| 4 | D | Nový průvodce Odkupné ze životního pojištění | `docs/clanky/odkupne-zivotni-pojisteni.md` |
| 5 | E | Texty a umístění interních odkazů | poznámky v souborech z bodů 3 a 4, případně samostatně |

Všechny cesty jsou relativní k `/workspace/finkontrolka-docs/`. Podklady: stávající články v `docs/clanky/` a v `/workspace/finkontrolka/clanky/` (obsah je stejný).

## Společná pravidla (platí pro všechny části A–E)

- Jde o **Finkontrolku** (finkontrolka.cz), anonymní online kontrolu smlouvy životního pojištění. Nic z NALADY ani jiných projektů sem nepatří.
- **Žádné sliby úspor**, žádné „ušetříte“, žádné doporučení produktu. **Žádné názvy pojišťoven**, žádné „nejlepší“ ani srovnání pojišťoven nebo produktů.
- **Každé číslo musí mít zdroj** (zákon, ČNB, MF, ČSSZ, Finanční správa) s odkazem a datem ověření. Neověřené číslo do textu nepatří; když zdroj nenajdete, číslo vynechejte a napište to do poznámek.
- **Nejde o právní ani daňové poradenství.** U textů o lhůtách a daních nechte krátkou poznámku, například: „Jde o obecný přehled, ne o právní ani daňovou radu. Rozhoduje vaše konkrétní smlouva, pojistné podmínky a aktuální znění zákona.“ (U daňového průvodce místo „aktuální znění zákona“ uveďte „aktuální znění zákona o daních z příjmů“.)
- Čtenáři se **vyká**.
- **Konvence sekce Průvodce** (podle živých stránek 15. 12. 2026 a souborů v `docs/clanky/`):
  - URL jsou krátké a pod `/pruvodce/`: `/pruvodce/<slug>`. Interní odkazy pište také s `/pruvodce/` (v markdownu článků z 9. 12. jsou ještě staré cesty bez `/pruvodce/`, na webu už vedou na nové).
  - Kategorie: **Životní pojištění**. Sekce: **Průvodce**. Drobečky: Průvodce › Životní pojištění › článek.
  - Hned za první větou je blok **„## Ve zkratce“** (3–4 věty, odpověď na hlavní dotaz), pak výzva k vyzkoušení nástroje (citace `> **…** … [Zkontrolovat smlouvu](https://finkontrolka.cz/#nahrat)`).
  - První věta článku přímo odpovídá na hlavní dotaz a obsahuje přesnou frázi.
  - Krátké samostatné odstavce, H2 formulované jako témata nebo otázky.
  - Na konci viditelné **„## Časté otázky“** s otázkami jako `###`, druhá výzva k nástroji, řádek „Aktualizováno: datum“, pak `## Zdroje` (odkaz + co z něj je převzato + datum ověření) a `## Poznámky pro SEO / Michala`.
  - Nahoře blok `## Metadata` (URL, Title + počet znaků, Meta description + počet znaků, H1, Kategorie, Sekce, Doporučená URL, Štítek na kartě (HP), Nadpis karty (HP), Popisek karty (HP)) a `## Osnova (H2/H3)`.
  - Title do 60 znaků včetně „ | Finkontrolka“, meta description do 155 znaků. Rozsah nových průvodců 900–1 400 slov.
- Data: **GSC** = Google Search Console, property sc-domain:finkontrolka.cz, období 17. 11.–15. 12. 2026 (data jsou až od 9. 12.), dotaz + stránka, formát „zobrazení / kliknutí / průměrná pozice“. **MM** = Marketing Miner, trh CZ, měsíční hledanost; yoy = meziroční změna. Malé počty v GSC (1–4 zobrazení) berte jako signál formulace, ne jako objem.

---

# Část A: Úprava článku Výpověď

Část A zadání `docs/zadani-copywriter-2026-12-15.md`. **Výstupní soubor:** `docs/clanky/vypoved-uprava.md` (celý upravený článek ve stejném formátu jako `docs/clanky/vypoved-zivotniho-pojisteni.md`, plus na konci seznam provedených změn).

**Stránka:** https://finkontrolka.cz/pruvodce/vypoved-zivotniho-pojisteni
**Výchozí text:** `docs/clanky/vypoved-zivotniho-pojisteni.md` (živá stránka odpovídá tomuto souboru, kontrola 15. 12. 2026).

(Společná pravidla viz úvod.)

## Proč se článek upravuje

Stránka má nejvíc zobrazení z celého webu: 41 zobrazení, 1 kliknutí, průměrná pozice 34,7 (GSC, součet za stránku). Lidé ji ale nacházejí hlavně na dotazy se slovem **„zrušení“** a na otázky o penězích a dopadech, zatímco článek mluví převážně o „výpovědi“.

**Dotazy, na které se stránka v Googlu zobrazila (GSC, přesné znění):**

| Dotaz | Zobrazení | Kliknutí | Pozice |
| --- | --- | --- | --- |
| zrušeni životniho pojištěni a jeho dopady | 3 | 0 | 26,7 |
| jak dlouho trva vyplaceni životniho pojištěni | 3 | 0 | 49,3 |
| dopady předčasneho ukončeni životniho pojištěni | 2 | 0 | 33,0 |
| když přestanu platit | 2 | 0 | 32,5 |
| investiční životní pojištění zrušení | 2 | 0 | 59,5 |
| zrušeni životniho pojištěni předčasně | 2 | 0 | 38,5 |
| zruseni zivotniho pojisteni | 2 | 0 | 71,0 |
| zrušení životního pojištění | 1 | 0 | 47,0 |
| jak zrušit životní pojištění | 1 | 0 | 95,0 |
| jak vypovědět životní pojištění | 1 | 0 | 91,0 |
| životní pojištění výpověď | 1 | 0 | 73,0 |
| ukončení životního pojištění | 1 | 0 | 48,0 |
| životní pojištění ukončení | 1 | 0 | 53,0 |
| z životního pojištění může být odkupné vyplaceno pouze | 1 | 0 | 41,0 |

(Dotaz „nn životní pojištění výpověď“ obsahuje název pojišťovny, proto ho nepokrývejte. Poslední řádek vypadá jako testová otázka, neřešte ho.)

**Hledanost (MM, CZ, za měsíc):**

| Fráze | Hledanost | yoy |
| --- | --- | --- |
| jak zrušit životní pojištění | 120 | −26 % |
| zrušení životního pojištění | 110 | −53 % |
| zruseni zivotniho pojisteni (bez diakritiky) | 90 | +146 % |
| ukončení životního pojištění | 100 | +53 % |
| jak vypovědět životní pojištění | 70 | +86 % |
| výpověď životního pojištění | 60 | −44 % |
| zrušení životního pojištění vrácení peněz | 160 | −65 % |
| odkupné životní pojištění | 120 | +71 % |

MM u „zrušení životního pojištění“ i u „výpověď životního pojištění“ ukazuje featured snippet, proto má smysl mít nahoře krátkou přímou odpověď (blok „Ve zkratce“ už existuje, jen do něj doplňte slovo „zrušení“).

## Co udělat

### 1. Title (nový), meta description (návrh), H1 beze změny

- **Nový title:** `Zrušení životního pojištění: výpověď, odkupné | Finkontrolka` (60 znaků).
- **H1 zůstává:** `Výpověď životního pojištění: co zkontrolovat, než smlouvu ukončíte`. **URL se nemění.**
- **Meta description, návrh:** `Zrušení a výpověď životního pojištění: lhůty podle občanského zákoníku, odkupné a proč nerušit starou smlouvu, dokud vás nepřijmou do nové.` (139 znaků). Můžete ji upravit, ale musí v ní být „zrušení“ a musí zůstat do 155 znaků.
- Popisek a štítek karty na homepage („Výpověď“, „Výpověď životního pojištění: co zkontrolovat“) neměňte.

### 2. Přirozené použití „zrušení / jak zrušit / ukončení“

- Slovo „zrušení“ (nebo „zrušit“, „ukončení“) použijte v bloku „Ve zkratce“ a v 1–2 nadpisech H2, kde to zní přirozeně. Návrhy:
  - H2 „Než smlouvu ukončíte“ → „Než smlouvu zrušíte nebo vypovíte“ (volitelné).
  - Do „Ve zkratce“ doplňte jednu větu, že zrušit životní pojištění lze výpovědí, odstoupením nebo dohodou a že samotné přestání platit výpověď není (vše už v článku je, se zdroji § 2805, § 2807, § 2808, § 2802, § 2804).
- Nevkládejte fráze násilně a neopakujte je v každé větě. „Zrušení“ je v běžné řeči souhrnné slovo pro ukončení smlouvy; vysvětlete jednou větou, že zákon mluví o výpovědi, odstoupení a dohodě.
- První větu článku neměňte (je přesně formulovaná podle § 2807).

### 3. Nové otázky do „Časté otázky“

Dnešní FAQ má 5 otázek, z toho „Dostanu při výpovědi zpět zaplacené peníze?“. Cíl je 6–8 otázek celkem. Nové nebo upravené otázky (odpovědi jen z toho, co už článek říká a cituje):

1. **„Dostanu při zrušení životního pojištění peníze zpět?“** (GSC i MM: „zrušení životního pojištění vrácení peněz“ 160, MM). Stávající otázku „Dostanu při výpovědi zpět zaplacené peníze?“ přepište na tuto formulaci, obsah ponechte: z rizikového pojištění se při ukončení nic nevyplácí (MF); u pojištění se spořicí nebo investiční složkou může vzniknout nárok na odkupné, které může být nižší než hodnota účtu; při odstoupení do 30 dnů vrací pojišťovna zaplacené pojistné (§ 2808 odst. 5). Neslibujte žádnou částku.
2. **„Jak dlouho trvá vyplacení odkupného?“** (GSC: „jak dlouho trva vyplaceni životniho pojištěni“, 3 zobrazení, pozice 49,3). Odpověď podle § 2842, který článek už cituje: pojišťovna vyplatí odkupné do tří měsíců od doručení žádosti a výplatou pojištění zaniká. Výši odkupného sdělí na žádost do jednoho měsíce, včetně výpočtu (§ 2842 odst. 2). Nárok: u pojištění s běžným pojistným, pokud bylo zaplaceno pojistné nejméně za dva roky a smlouva odkupné nevylučuje (§ 2842); u pojištění pro případ smrti na přesně určenou dobu jen, pokud je to výslovně ujednáno (§ 2843).
3. **„Co se stane, když přestanu platit životní pojištění?“** (GSC: „když přestanu platit“, 2 zobrazení, pozice 32,5). Odpověď podle podsekce „Proč nestačí přestat platit“: neplacení není výpověď; pojištění zanikne, až když vás pojišťovna upomene a nezaplatíte ani v dodatečné lhůtě, která musí trvat nejméně měsíc od doručení upomínky (§ 2804). U některých životních pojištění se při neplacení pojištění změní na pojištění se sníženou pojistnou částkou (§ 2838).
4. Volitelně: **„Jaké má zrušení životního pojištění dopady?“** (GSC: „zrušeni životniho pojištěni a jeho dopady“, pozice 26,7; „dopady předčasneho ukončeni životniho pojištěni“). Odpověď ze sekce „Než smlouvu ukončíte“ a „Co ve smlouvě zkontrolovat“: ztráta krytí, poplatky za ukončení, nové posouzení zdravotního stavu (ČNB), možné daňové dopady, například povinnost dodatečného zdanění (ČNB). Daňové podmínky nerozvádějte; až vznikne průvodce Daně, odkažte na něj.

Odpovědi ve FAQ pište jako 2–4 samostatné věty s uvedením paragrafu.

### 4. Interní odkaz na plánovaný průvodce Odkupné

- Plánuje se nový průvodce **`/pruvodce/odkupne-zivotni-pojisteni`** (kolik a kdy se vrací). **Odkaz přidejte až ve chvíli, kdy stránka existuje**, do té doby ho do textu nedávejte (dnes vrací 404).
- Až bude: v sekci „Odkupné při výpovědi“ nahraďte nebo doplňte větu odkazem, například: „Kolik se při zrušení vrací a kdy, popisuje průvodce [Odkupné ze životního pojištění](/pruvodce/odkupne-zivotni-pojisteni).“ Do poznámek napište, že odkaz čeká na vydání.
- Rozdělení záměru: tento článek = **jak a kdy smlouvu ukončit**; průvodce Odkupné = **kolik a kdy se vrací**. Proto sekci „Odkupné při výpovědi“ nerozšiřujte.
- Plánuje se také průvodce Daně (`/pruvodce/zivotni-pojisteni-a-dane`); odkaz na něj stejně až po vydání, z odrážky „Daně“ v sekci „Co ve smlouvě zkontrolovat“.

### 5. Co neměnit

- URL, H1, tabulku lhůt, větu pod tabulkou („obecný přehled … ne o právní radu“), rozhodnutí nedávat vzor výpovědi.
- Žádná nová tvrzení bez zdroje. Paragrafy znovu ověřte v konsolidovaném znění na zakonyprolidi.cz / e-Sbírce a aktualizujte datum ověření ve zdrojích.
- Aktualizujte řádek „Aktualizováno“.

## Odevzdat

`docs/clanky/vypoved-uprava.md`: celý článek v původní struktuře + na konci „Provedené změny“ (co se změnilo a proč) a „Čeká na vydání“ (odkazy na Odkupné a Daně).

---

# Část B: Úprava článku Investiční životní pojištění

Část B zadání `docs/zadani-copywriter-2026-12-15.md`. **Výstupní soubor:** `docs/clanky/investicni-uprava.md` (celý upravený článek ve stejném formátu jako `docs/clanky/investicni-zivotni-pojisteni.md`, plus seznam provedených změn).

**Stránka:** https://finkontrolka.cz/pruvodce/investicni-zivotni-pojisteni
**Výchozí text:** `docs/clanky/investicni-zivotni-pojisteni.md`.

(Společná pravidla viz úvod.)

## Proč se článek upravuje

Stránka má 31 zobrazení, 0 kliknutí, průměrnou pozici 40,0 (GSC, součet za stránku). Google ji ukazuje na dlouhé otázky o poplatcích a výnosech, na které článek odpovídá, ale ne v podobě samostatné otázky.

**Dotazy, na které se stránka v Googlu zobrazila (GSC, přesné znění):**

| Dotaz | Zobrazení | Kliknutí | Pozice |
| --- | --- | --- | --- |
| kolik mi z investičního životního pojištění reálně zůstane po poplatcích | 4 | 0 | 30,3 |
| která pojišťovna vysvětluje poplatky investičního životního pojištění nejjasněji | 4 | 0 | 28,0 |
| že mě u životního pojištění překvapí další poplatky | 3 | 0 | 51,3 |
| investiční životní pojištění | 2 | 0 | 48,0 |
| jak funguje investiční životní pojištění | 2 | 0 | 41,0 |
| jak poznám nereálné sliby o výnosech investičního životního pojištění | 2 | 0 | 28,0 |
| jak zjistím skutečné výnosy investičního životního pojištění | 2 | 0 | 51,5 |
| které investiční životní pojištění má nejlepší výnosy po odečtení poplatků | 2 | 0 | 42,5 |
| porovnej celkové poplatky investičního životního pojištění u českých pojišťoven. | 2 | 0 | 48,0 |
| pojištění investic | 1 | 0 | 12,0 |

(Dotazy s „která pojišťovna“, „porovnej“ a „nejlepší výnosy“ chtějí srovnání pojišťoven. Srovnání ani jména pojišťoven na web nepatří, proto je jako otázky nepřebírejte; případně na ně odpovězte neutrálně, viz níže.)

**Hledanost (MM, CZ, za měsíc):** investiční životní pojištění 280 (yoy −34 %), co je investiční životní pojištění 70 (+155 %), investiční životní pojištění nevýhody 60 (+74 %), investiční životní pojištění daně 130 (+114 %), životní pojištění s investiční složkou 30. Pro fráze o poplatcích IŽP MM žádný objem nevrátil; řídíme se proto dotazy z GSC.

## Co udělat

**Title, meta description, H1 a URL zůstávají beze změny.**

### 1. Nové otázky do „Časté otázky“ (3–4)

Dnešní FAQ má 6 otázek. Přidejte 3–4 nové, celkem nejvýš 9–10. Otázky formulujte co nejblíže znění z GSC. **Odpovídejte jen ze zdrojů, které článek už cituje** (ČNB: Upozornění k investičnímu životnímu pojištění; ČNB: Sdělení klíčových informací; ČNB: Deset věcí, na které si dát pozor; MF: Pojištění – život a zdraví; MF: Tipy a návody – pojištění; § 2842 občanského zákoníku). Zdroje před odevzdáním znovu otevřete a ověřte, že tvrzení stále platí.

1. **„Kolik mi z investičního životního pojištění reálně zůstane po poplatcích?“** (4 zobrazení, pozice 30,3)
   Podklady z článku: obecné číslo neexistuje, poměr se liší smlouvu od smlouvy; tři čísla z výpisu (kolik jste celkem zaplatili, kolik šlo na rizika a poplatky, kolik je dnes na účtu); počáteční náklady a riziko finanční ztráty při kratším trvání (MF); při předčasném zrušení může být vyplaceno méně, než je hodnota individuálního účtu (MF); výši odkupného sdělí pojišťovna do jednoho měsíce včetně výpočtu (§ 2842 odst. 2). Žádné procento ani částku neuvádějte.
2. **„Jak poznám nereálné sliby o výnosech investičního životního pojištění?“** (2 zobrazení, pozice 28,0)
   Podklady: modelace z kalkulačky pojišťovny nejsou podle ČNB právně závazné, ukazují jen jeden z možných průběhů a vycházejí z očekávaného zhodnocení, kterého nemusí být dosaženo (ČNB); výše zhodnocení nemusí být garantována a hodnota účtu kolísá (MF); riziko ztrát nese pojistník, nejde o spořicí produkt (ČNB); chtějte vysvětlení písemně (ČNB); sdělení klíčových informací shrnuje rizikový a výnosový profil a náklady (ČNB).
3. **„Jak zjistím skutečné výnosy investičního životního pojištění?“** (2 zobrazení, pozice 51,5)
   Podklady: výpis ze smlouvy (tři čísla výše), sazebník poplatků, smlouva a pojistné podmínky (zda je nějaká garance), písemný dotaz na pojišťovnu. Uveďte, že Finkontrolka výnosy fondů ani poplatky nehodnotí (článek to už říká).
4. Volitelně: **„Mohou mě u životního pojištění překvapit další poplatky?“** (GSC: „že mě u životního pojištění překvapí další poplatky“, 3 zobrazení, pozice 51,3). Podklady: druhy a výši poplatků určuje sazebník smlouvy; počáteční náklady (MF); chtějte sazebník a odpovědi písemně.

Volitelně jedna neutrální odpověď na srovnávací dotazy, jen pokud se vejde: **„Které investiční životní pojištění má nejnižší poplatky?“** → „Finkontrolka pojišťovny ani produkty neporovnává a nedoporučuje. Poplatky u své smlouvy zjistíte ze sazebníku a výpisu takto: …“ Bez jmen.

### 2. Nová sekce „Nevýhody a rizika“

- MM: „investiční životní pojištění nevýhody“ 60 (yoy +74 %).
- **Umístění:** nový H2 **„Nevýhody a rizika investičního životního pojištění“**. Doporučuji hned za sekci „Na co upozorňuje ČNB“ (nebo ji s ní spojit, pokud by se obsah opakoval). Do osnovy H2/H3 ji doplňte.
- **Obsah:** shrnutí do krátkého seznamu, jen z už citovaných zdrojů:
  - nejde o spořicí produkt, riziko ztrát z investice nese pojistník (ČNB);
  - s vloženými penězi nelze během trvání smlouvy volně disponovat bez finančních ztrát (ČNB);
  - počáteční náklady a riziko finanční ztráty při kratším trvání (MF);
  - při předčasném zrušení může být odkupné nižší než hodnota účtu (MF);
  - modelace nejsou závazné (ČNB);
  - dlouhodobost, schopnost platit dlouhodobě, věk při uzavření (ČNB, příklad 30 a více let je v článku už uvedený);
  - předčasné ukončení může být velmi nevýhodné (ČNB: Deset věcí);
  - část pojistného jde do investic, tedy se nepoužije na krytí rizik (článek, podsekce o rizikovém pojištění).
- Pište věcně, bez strašení a bez doporučení „neuzavírejte“. Žádné srovnání s jinými produkty nad rámec toho, co už článek říká o rizikovém pojištění.
- Pokud se část obsahu opakuje jinde v článku, raději zkraťte opakování a odkažte, ať článek zbytečně nenaroste. Rozsah celého článku držte zhruba do 1 600 slov.

### 3. Interní odkazy (až budou existovat)

- Plánovaný průvodce **Daně** (`/pruvodce/zivotni-pojisteni-a-dane`, MM „investiční životní pojištění daně“ 130) a **Odkupné** (`/pruvodce/odkupne-zivotni-pojisteni`). Dnes oba vracejí 404, proto odkazy zatím nedávejte; do poznámek napište, kam by po vydání patřily (Daně: věta o daňových dopadech v sekci „Odkupné: kolik dostanete při předčasném ukončení“; Odkupné: tamtéž).

### 4. Co neměnit

- Rozhodnutí o investiční části a Finkontrolce (upozornění na investiční složku se teprve ověřuje) a o KID zůstávají.
- Aktualizujte řádek „Aktualizováno“ a data ověření zdrojů.

## Odevzdat

`docs/clanky/investicni-uprava.md`: celý článek v původní struktuře + „Provedené změny“ + „Čeká na vydání“.

---

# Část C: Nový průvodce Životní pojištění a daně

Část C zadání `docs/zadani-copywriter-2026-12-15.md`. **Výstupní soubor:** `docs/clanky/zivotni-pojisteni-a-dane.md` ve stejném formátu jako stávající články v `docs/clanky/`.

(Společná pravidla viz úvod.)

## Tvrdé pravidlo pro tento průvodce: ověřit každý daňový údaj

- **Každé daňové tvrzení ověřte proti aktuálnímu znění zákona o daních z příjmů** (zákon č. 586/1992 Sb.) v [zakonyprolidi.cz](https://www.zakonyprolidi.cz/cs/1992-586) nebo v [e-Sbírce](https://www.e-sbirka.cz/), a proti aktuálním informacím **Finanční správy** ([financnisprava.gov.cz](https://www.financnisprava.gov.cz/)). U každého tvrzení uveďte paragraf nebo stránku a datum ověření.
- **Stránka Ministerstva financí „Tipy a návody – pojištění“ (aktualizována 12. 2. 2018) je pro daně zastaralá. Daňové podmínky z ní nepřebírejte.** (Pro nedaňová tvrzení o pojištění ji použít lze, stejně jako ve stávajících článcích.)
- **Limity, lhůty, věk, podmínky smlouvy a sazby daně označte v konceptu jako „[OVĚŘIT]“**, dokud je neověříte v aktuálním zdroji. Do finálního textu smí jen ověřené údaje; co ověřit nejde, vynechte a napište do poznámek.
- **Žádné částky, limity ani procenta bez zdroje.** I ověřené částky uveďte jen s odkazem na paragraf nebo stránku Finanční správy a s datem ověření.
- Pozor na změny zákona v čase: ověřte, jaké znění platí pro zdaňovací období, o kterém píšete, a napište to do textu nebo poznámek („platné znění k …“).
- Nepoužívejte weby pojišťoven, srovnávačů ani poradců jako zdroj daňových pravidel.

## Metadata (návrh)

- **URL:** `/pruvodce/zivotni-pojisteni-a-dane` (dnes 404, nová stránka)
- **Title:** `Životní pojištění a daně: odpočet a dodanění | Finkontrolka` (59 znaků)
- **Meta description (návrh):** `Životní pojištění a daně: kdy lze pojistné odečíst od základu daně, jaké podmínky musí smlouva splnit a co znamená dodanění při zrušení.` (136 znaků). Upravte podle toho, co skutečně ověříte; do 155 znaků.
- **H1 (návrh):** `Životní pojištění a daně: odpočet pojistného a dodanění při zrušení`
- **Kategorie:** Životní pojištění · **Sekce:** Průvodce
- **Štítek na kartě (HP):** `Daně`
- **Nadpis karty (HP), návrh:** `Životní pojištění a daně: odpočet a dodanění`
- **Popisek karty (HP), návrh:** `Kdy lze pojistné odečíst od základu daně a co znamená dodanění při zrušení smlouvy.`

## Cílové fráze (MM, CZ, za měsíc)

| Fráze | Hledanost | yoy |
| --- | --- | --- |
| životní pojištění daně | 290 | −66 % |
| životní pojištění sleva na dani | 170 | +75 % |
| životní pojištění odpočet daně | 140 | −21 % |
| investiční životní pojištění daně | 130 | +114 % |
| životní pojištění a daně | 120 | – |
| rizikové životní pojištění daně | 90 | – |
| zrušení životního pojištění dodanění | 50 | +225 % |
| zrušení životního pojištění daně | 50 | – |
| zrušení životního pojištění vrácení daně | 30 | – |
| odpočet životního pojištění | 40 | – |
| daňový odpočet životní pojištění | 20 | – |
| mimořádný výběr z životního pojištění | 20 | – |

Poznámky k frázím:
- Lidé hledají i „sleva na dani“, ale u životního pojištění jde podle dosavadních článků o **odpočet od základu daně**, ne o slevu na dani. **[OVĚŘIT]** v zákoně, jak je to správně, a v textu rozdíl krátce vysvětlit, pokud to zdroj potvrdí. Frázi „sleva na dani“ můžete použít v otázce („Je životní pojištění sleva na dani?“), ale odpověď musí být přesná.
- MM obtížnost: „zrušení životního pojištění daně“ 28, „… dodanění“ 45.
- Ve výsledcích vyhledávání na daňové dotazy jsou podle ruční kontroly 15. 12. hlavně stránky pojišťoven a srovnávač. My nabízíme neutrální průvodce se zdroji, bez jmen pojišťoven.

## Osnova (návrh)

1. **První věta:** přímá odpověď, že zaplacené pojistné na soukromé životní pojištění lze za podmínek stanovených zákonem odečíst od základu daně **[OVĚŘIT přesnou formulaci podle zákona]**.
2. **Ve zkratce** (3–4 věty): odpočet a jeho hlavní podmínky, dodanění při předčasném ukončení, odkaz na oficiální zdroj, věta, že nejde o daňovou radu. Výzva k nástroji.
3. **H2: Co znamená odpočet pojistného na životní pojištění od základu daně** – vysvětlit pojem; případně rozdíl proti „slevě na dani“ **[OVĚŘIT]**.
4. **H2: Kdo si může pojistné odečíst** – poplatník, smlouva sjednaná na vlastní život / případně jiná osoba **[OVĚŘIT, koho zákon připouští]**.
5. **H2: Jaké podmínky musí smlouva splnit** – podmínky podle zákona (například výplata plnění, doba trvání, věk) **[OVĚŘIT každou podmínku a její znění; žádné číslo bez paragrafu]**. Uvést, kde si podmínky ověřit ve své smlouvě.
6. **H2: Kolik lze odečíst** – limit a pravidla **[OVĚŘIT; částku uvést jen s paragrafem]**, jak se limit použije, pokud má poplatník více smluv **[OVĚŘIT]**, co doložit (potvrzení pojišťovny) **[OVĚŘIT u Finanční správy]**.
7. **H2: Rizikové a investiční životní pojištění a daně** – zda a za jakých podmínek se odpočet týká rizikového pojištění a pojištění s investiční složkou **[OVĚŘIT]**. Bez hodnocení, které je „lepší“.
8. **H2: Dodanění při zrušení životního pojištění** – kdy vzniká povinnost dodanit dříve uplatněné odpočty, jak se postupuje, co se vrací / dodatečně zdaňuje **[OVĚŘIT v zákoně; žádné sazby bez zdroje]**. Výjimky, pokud je zákon stanoví **[OVĚŘIT]**. Sem patří i mimořádný výběr, pokud ho zákon daňově upravuje **[OVĚŘIT]**.
9. **H2: Co si ověřit před zrušením nebo změnou smlouvy** – praktický seznam: zjistit, zda jste odpočet uplatňovali, vyžádat si potvrzení, ověřit podmínky u Finanční správy nebo daňového poradce; nerušit starou smlouvu, dokud není přijatá nová (odkaz na článek Výpověď).
10. **H2: Jak zkontrolovat, co smlouva kryje** – krátce, odkaz na kontrolu a na průvodce Kontrola.
11. **Časté otázky** (níže), výzva, „Aktualizováno“, zdroje, poznámky.

Poznámka pod sekcemi s podmínkami: „Jde o obecný přehled, ne o daňovou radu. Rozhoduje aktuální znění zákona o daních z příjmů a vaše konkrétní situace.“

## FAQ (návrh otázek; odpovědi až po ověření)

1. Je životní pojištění sleva na dani, nebo odpočet? **[OVĚŘIT]**
2. Kolik si můžu odečíst za životní pojištění? **[OVĚŘIT limit]**
3. Jaké podmínky musí smlouva splnit, abych si mohl pojistné odečíst? **[OVĚŘIT]**
4. Můžu si odečíst pojistné na rizikové životní pojištění? **[OVĚŘIT]**
5. Co je dodanění při zrušení životního pojištění? **[OVĚŘIT]**
6. Musím při zrušení životního pojištění vrátit daň? **[OVĚŘIT]**
7. Jak doložím zaplacené pojistné? **[OVĚŘIT u Finanční správy]**

Odpovědi pište jako 2–4 samostatné věty s odkazem na paragraf nebo Finanční správu.

## Interní odkazy

- Na tento průvodce budou odkazovat: článek Výpověď (odrážka „Daně“), článek Investiční (věta o daňových dopadech), plánovaný průvodce Odkupné. Viz část E.
- Z tohoto průvodce: na [Výpověď životního pojištění](/pruvodce/vypoved-zivotniho-pojisteni), [Investiční životní pojištění](/pruvodce/investicni-zivotni-pojisteni), [Jak zkontrolovat životní pojištění](/pruvodce/kontrola-zivotniho-pojisteni); na Odkupné až po jeho vydání.

## Odevzdat

`docs/clanky/zivotni-pojisteni-a-dane.md`. V poznámkách uveďte seznam všech daňových tvrzení s paragrafem/stránkou a datem ověření a seznam toho, co se ověřit nepodařilo.

---

# Část D: Nový průvodce Odkupné ze životního pojištění

Část D zadání `docs/zadani-copywriter-2026-12-15.md`. **Výstupní soubor:** `docs/clanky/odkupne-zivotni-pojisteni.md` ve stejném formátu jako stávající články v `docs/clanky/`.

(Společná pravidla viz úvod.)

## Záměr a rozdělení s článkem Výpověď

- **Článek [Výpověď životního pojištění](/pruvodce/vypoved-zivotniho-pojisteni) = jak a kdy smlouvu ukončit** (lhůty, způsoby ukončení, co ve výpovědi uvést).
- **Tento průvodce = kolik a kdy se vrací** (co je odkupné, kdy na něj vzniká nárok, proč bývá nižší, jak zjistit výši, kdy se vyplácí).
- Aby nevznikla kanibalizace: lhůty výpovědi zde jen krátce shrňte a odkažte na článek Výpověď. Naopak článek Výpověď dostane odkaz sem (až tento průvodce vyjde).
- Lidé na článek Výpověď přicházejí i s otázkami o penězích (GSC, přesné znění): „jak dlouho trva vyplaceni životniho pojištěni“ (3 zobrazení, pozice 49,3), „zrušeni životniho pojištěni a jeho dopady“ (3, pozice 26,7), „investiční životní pojištění zrušení“ (2, pozice 59,5).

## Metadata (návrh)

- **URL:** `/pruvodce/odkupne-zivotni-pojisteni` (dnes 404, nová stránka)
- **Title:** `Odkupné ze životního pojištění: kolik a kdy | Finkontrolka` (58 znaků)
- **Meta description (návrh):** `Odkupné při zrušení životního pojištění: kdy na něj máte nárok, kde zjistíte jeho výši a kdy ho pojišťovna vyplatí.` (115 znaků)
- **H1 (návrh):** `Odkupné ze životního pojištění: kolik dostanete při zrušení a kdy`
- **Kategorie:** Životní pojištění · **Sekce:** Průvodce
- **Štítek na kartě (HP):** `Odkupné`
- **Nadpis karty (HP), návrh:** `Odkupné ze životního pojištění: kolik a kdy`
- **Popisek karty (HP), návrh:** `Kdy máte nárok na odkupné, proč může být nižší než hodnota účtu a kdy ho pojišťovna vyplatí.`

## Cílové fráze (MM, CZ, za měsíc)

| Fráze | Hledanost | yoy |
| --- | --- | --- |
| zrušení životního pojištění vrácení peněz | 160 | −65 % |
| odkupné životní pojištění | 120 | +71 % |
| odkupné | 60 | – (nejednoznačné slovo) |
| životní pojištění odkupné | 10 | – |

MM pro „odkupná hodnota“, „hodnota životního pojištění“ a „jak zjistit hodnotu“ žádný objem nevrátil. Fráze „z životního pojištění může být odkupné vyplaceno pouze“ (MM 230) vypadá jako testová otázka, necílit na ni.

## Zdroje, ze kterých lze vycházet (už použité ve stávajících článcích; před psaním znovu ověřit)

- Zákon č. 89/2012 Sb., občanský zákoník: § 2842 (nárok na odkupné, sdělení výše do jednoho měsíce včetně výpočtu, výplata do tří měsíců od doručení žádosti, výplatou pojištění zaniká), § 2843 (pojištění pro případ smrti na přesně určenou dobu), § 2808 odst. 5 (vrácení pojistného při odstoupení). [zakonyprolidi.cz](https://www.zakonyprolidi.cz/cs/2012-89), [e-Sbírka](https://www.e-sbirka.cz/sb/2012/89).
- MF: [Tipy a návody – pojištění](https://financnigramotnost.gov.cz/cs/tipy-navody/tipy-a-navody-financni-vzdelavani/pojisteni): rizikové pojištění bez spořicí složky, při předčasném zrušení může být vyplaceno méně, než je hodnota individuálního účtu. (Pro daně tuto stránku nepoužívejte, je z roku 2018.)
- ČNB: [Deset věcí, na které si dát pozor](https://www.cnb.cz/cs/dohled-financni-trh/ochrana-spotrebitele/deset-veci-na-ktere-si-dat-pozor-pri-sjednavani-pojisteni/): rizika předčasného ukončení, daňové dopady.
- ČNB: [Upozornění k investičnímu životnímu pojištění](https://www.cnb.cz/cs/dohled-financni-trh/vykon-dohledu/upozorneni-pro-verejnost/upozorneni-pro-verejnost-k-uzavirani-smluv-investicniho-zivotniho-pojisteni/).

Pokud budete potřebovat další pravidla (například jak se odkupné počítá), najděte je v zákoně nebo u ČNB/MF a uveďte zdroj. **Žádné modelové částky ani procenta**, ani „typicky dostanete X“.

## Osnova (návrh)

1. **První věta:** přímá odpověď, co je odkupné: částka, kterou pojišťovna vyplatí, když životní pojištění skončí před koncem pojistné doby, pokud na něj vznikl nárok (§ 2842).
2. **Ve zkratce:** kdy nárok vzniká, že odkupné může být nižší než zaplacené pojistné nebo hodnota účtu, lhůty sdělení a výplaty, odkaz na zdroj. Výzva k nástroji.
3. **H2: Co je odkupné** – definice, rozdíl proti vrácení zaplaceného pojistného při odstoupení (§ 2808 odst. 5).
4. **H2: Dostanu při zrušení životního pojištění peníze zpět?** (MM: „zrušení životního pojištění vrácení peněz“ 160) – podle typu pojištění: rizikové nemá spořicí složku a nic se nevyplácí (MF); u pojištění se spořicí nebo investiční složkou může vzniknout nárok na odkupné.
5. **H2: Kdy máte na odkupné nárok** – podmínky podle § 2842 (běžné pojistné, pojistné zaplacené nejméně za dva roky, smlouva odkupné nevylučuje); § 2843.
6. **H2: Proč může být odkupné nižší** – MF: při předčasném zrušení může být vyplaceno méně, než je hodnota individuálního účtu; počáteční náklady (MF). Bez čísel.
7. **H2: Jak zjistím výši odkupného** – požádat pojišťovnu; sdělí ji do jednoho měsíce včetně výpočtu (§ 2842 odst. 2); co si připravit (číslo smlouvy), chtít písemně.
8. **H2: Jak dlouho trvá vyplacení odkupného** – do tří měsíců od doručení žádosti, výplatou pojištění zaniká (§ 2842).
9. **H2: Daně a odkupné** – jen obecně podle ČNB (ukončení může mít daňové dopady, například povinnost dodatečného zdanění); odkaz na průvodce Daně, až vyjde.
10. **H2: Než o odkupné požádáte** – ztráta krytí, nová smlouva a nové posouzení zdravotního stavu (ČNB); odkaz na [Výpověď životního pojištění](/pruvodce/vypoved-zivotniho-pojisteni) pro postup ukončení a na kontrolu smlouvy.
11. **Časté otázky**, výzva, „Aktualizováno“, zdroje, poznámky.

Pod sekcemi s lhůtami: „Jde o obecný přehled podle občanského zákoníku, ne o právní radu. Rozhoduje vaše konkrétní smlouva a pojistné podmínky.“

## FAQ (návrh)

1. Dostanu při zrušení životního pojištění peníze zpět?
2. Co je odkupné ze životního pojištění?
3. Kdy mám na odkupné nárok?
4. Jak zjistím, kolik odkupné dělá?
5. Jak dlouho trvá vyplacení odkupného?
6. Proč je odkupné nižší, než kolik jsem zaplatil?
7. Vyplácí se odkupné z rizikového životního pojištění?

## Interní odkazy (obousměrně)

- **Z tohoto průvodce** → [Výpověď životního pojištění](/pruvodce/vypoved-zivotniho-pojisteni) (jak a kdy ukončit), [Investiční životní pojištění](/pruvodce/investicni-zivotni-pojisteni) (odkupné u investičních smluv), [Jak zkontrolovat životní pojištění](/pruvodce/kontrola-zivotniho-pojisteni).
- **Sem** → z článku Výpověď (sekce „Odkupné při výpovědi“) a z článku Investiční (sekce „Odkupné: kolik dostanete při předčasném ukončení“), až tento průvodce vyjde.
- Na průvodce Daně odkazujte až po jeho vydání.

## Odevzdat

`docs/clanky/odkupne-zivotni-pojisteni.md`.

---

## Část E: Interní prolinkování nových průvodců

Platí pro nové průvodce **Daně** (`/pruvodce/zivotni-pojisteni-a-dane`) a **Odkupné** (`/pruvodce/odkupne-zivotni-pojisteni`). Odkazy se přidávají **až ve chvíli, kdy daná stránka existuje** (dnes obě vracejí 404). Samotné vložení odkazů do šablon webu udělá vývoj; vy připravte texty a umístění.

### 1. Homepage: sekce „Průvodce životním pojištěním“ (karty)

Stav 15. 12. 2026: tři karty se štítky **Kontrola**, **Investiční**, **Výpověď**, pod nimi nadpis a krátký popisek. Nové karty ve stejném stylu (štítek = jedno krátké slovo):

| Štítek | Nadpis karty (návrh) | Popisek karty (návrh) | Odkaz |
| --- | --- | --- | --- |
| Daně | Životní pojištění a daně: odpočet a dodanění | Kdy lze pojistné odečíst od základu daně a co znamená dodanění při zrušení smlouvy. | /pruvodce/zivotni-pojisteni-a-dane |
| Odkupné | Odkupné ze životního pojištění: kolik a kdy | Kdy máte nárok na odkupné, proč může být nižší než hodnota účtu a kdy ho pojišťovna vyplatí. | /pruvodce/odkupne-zivotni-pojisteni |

Popisky u daňové karty upravte podle toho, co Copywriter skutečně ověří. Pokud by pět karet bylo na homepage příliš, rozhodne Michal; minimálně musí být oba průvodci na rozcestníku /pruvodce.

### 2. Homepage: sekce „Na co se u životního pojištění dívat“ (7 bodů)

Stav 15. 12. 2026: sedm bodů (01 Kryje velká rizika … 07 U pojištění k úvěru víte, kdo je smluvní stranou) **neobsahuje žádný odkaz**. Žádný z bodů se netýká daní ani odkupného přímo, proto do textu bodů odkazy nevkládejte násilně. Návrh: pod seznam 7 bodů přidat jeden řádek „Související průvodci:“ s odkazy na nové průvodce (a případně na stávající), například „Související průvodci: [Odkupné ze životního pojištění](/pruvodce/odkupne-zivotni-pojisteni) · [Životní pojištění a daně](/pruvodce/zivotni-pojisteni-a-dane)“. Zda řádek přidat, rozhodne Michal; text řádku připravte.

### 3. Rozcestník /pruvodce

Stav 15. 12. 2026: nahoře hlavní průvodce Kontrola, pod ním řádky s kategorií „Životní pojištění“, datem, délkou čtení, nadpisem (H1 článku) a popisem. Nové řádky ve stejném stylu, kategorie **Životní pojištění**:
- Daně: nadpis = H1 průvodce Daně; popis = meta description nebo popisek karty.
- Odkupné: nadpis = H1 průvodce Odkupné; popis = meta description nebo popisek karty.

### 4. Články (1–2 na každý nový průvodce)

| Nový průvodce | Odkud odkázat | Kde přesně |
| --- | --- | --- |
| Daně | Výpověď | odrážka „Daně“ v sekci „Co ve smlouvě zkontrolovat“ |
| Daně | Investiční | věta o daňových dopadech v sekci „Odkupné: kolik dostanete při předčasném ukončení“ |
| Daně | Odkupné (nový) | H2 „Daně a odkupné“ |
| Odkupné | Výpověď | sekce „Odkupné při výpovědi“ |
| Odkupné | Investiční | sekce „Odkupné: kolik dostanete při předčasném ukončení“ |

Text odkazu pište popisně (například „Odkupné ze životního pojištění“, „Životní pojištění a daně“), ne „zde“ nebo „více“. Odkazy ve stávajících článcích pište s `/pruvodce/`.

---

## Co v zadání není

- Nerozhodnuté body z reportu (vzor výpovědi, záměr „kalkulačka“, FAQ „Vyplatí se životní pojištění?“, další průvodci o invaliditě, hypotéce a typech pojištění) v tomto zadání nejsou.
- Registrace v Seznam Webmaster a Bing Webmaster Tools je úkol pro Michala, ne pro Copywritera.
