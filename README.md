# Finkontrolka – kontrola životního pojištění

Webová aplikace, která vyhodnotí smlouvu životního pojištění podle situace domácnosti.

## Jak to funguje

1. Uživatel nahraje PDF smlouvy. Text se z něj vytáhne v prohlížeči (`src/jadro/pdf.ts`).
2. V prohlížeči se odstraní osobní údaje (`src/jadro/redact.ts`). Z rodného čísla zůstane jen věk a pohlaví.
3. Uživatel vidí text, který se má odeslat, a může ho upravit.
4. Anonymizovaný text jde na `/api/extract` (`server/index.ts`), kde ho model převede do struktury `src/zivotni/schema.ts`.
5. Uživatel zkontroluje rozpoznané částky a vyplní krátký dotazník.
6. Vyhodnocení (`src/zivotni/evaluate.ts`) proběhne v prohlížeči. Dotazník se nikam neodesílá.

## Pojistné podmínky

Výluky a omezení bere report z databáze `data/produkty/`. Když v ní produkt není, může uživatel v kroku 5 nahrát PDF pojistných podmínek. Text se vytáhne v prohlížeči, odmítne se dokument s rodným číslem (smlouva) a zbytek jde na `/api/podminky` (`server/podminky.ts`), kde ho model převede do struktury `src/zivotni/podminky.ts`. Výsledek je ve výsledku označený jako neověřený.

Server přehled (ne text dokumentu) uloží do `data/ke-schvaleni/` (mimo git; složku lze změnit proměnnou `PODMINKY_KE_SCHVALENI`). Ostatním uživatelům se nabídne až po ruční kontrole:

1. Otevřete soubor a porovnejte body s podmínkami, opravte chyby.
2. Zkontrolujte `shoda` (klíčová slova pojišťovny a produktu bez diakritiky, podle kterých se záznam páruje se smlouvou) a doplňte `overeno` datem kontroly.
3. Přesuňte soubor do `data/produkty/`, commitněte a nasaďte.

## Ohlasy z posledního kroku

Panel „Pomohla vám kontrola?“ posílá na `/api/ohlas` (`server/ohlasy.ts`) odpověď Ano/Ne (po „Ne“ volitelně důvod z nabídky) a zájem o další typy kontrol. Ukládají se do `data/ohlasy/` (mimo git; složku lze změnit proměnnou `OHLASY`) jako řádky JSON jen s datem, bez adresy IP a bez vazby na smlouvu. Nepovinný e-mail jde do zvláštního souboru `emaily.jsonl`. E-mail je osobní údaj: smí se použít jen k oznámení o spuštění vybraných kontrol a na žádost se musí smazat.

## Uspořádání kódu

- `src/jadro/` je společné pro každý typ dokumentu: čtení PDF, anonymizace, náhled odesílaného textu, pomocné funkce.
- `src/zivotni/` je modul životního pojištění: struktura smlouvy, otázky, pravidla hodnocení a obrazovky kroků 3–5.
- `index.html` je statická homepage (obsah pro vyhledávače) a kostra kroků; `src/main.ts` přepíná kroky přes History API a drží stav jen v paměti stránky.
- Vzhled vychází z `design/kontrola-pojisteni.pen`.

## Průvodce (články)

Texty článků jsou v `docs/clanky/*.md` (metadata, text, zdroje; poznámky pro SEO se na web nedostanou).
Při každém spuštění Vite z nich `scripts/clanky` vygeneruje statické stránky: výpis `/pruvodce`,
detail každého článku na `/pruvodce/<název souboru>` a stránku 404. Sekci se třemi články
na homepage vkládá Vite na místo značky `<!-- clanky-na-homepage -->` v `index.html`. Vygenerované soubory `.html`
v kořeni nejsou v repozitáři.

Nový článek: přidat soubor do `docs/clanky`, doplnit větu do rámečku „Z průvodce“
v `scripts/clanky/nastaveni.ts` a adresu do `public/sitemap.xml`. Kategorie a shrnutí „Ve zkratce“ se berou z článku. Testy hlídají,
že věta je v článku doslova a že sitemap článek zná. Datum v řádku „Aktualizováno“ se propíše do
stránky i do strukturovaných dat.

Obrázek pro sdílení (`og:image`) má každý článek vlastní: `npm run og` ho vykreslí podle šablony
z návrhu (štítek karty a název článku) do `public/og/pruvodce/<název souboru>.png`. Obrázky jsou
v repozitáři, protože se kreslí v prohlížeči (Playwright). Po změně názvu nebo štítku a u nového
článku je potřeba příkaz spustit znovu; test na to upozorní.

Kalkulačka dodanění: značku `[KALKULACKA_DODANENI]` v textu článku nahradí generátor formulářem
(`scripts/clanky/kalkulacka.ts`). Výpočet je v `src/kalkulacka/dodaneni.ts` podle
`docs/specifikace-kalkulacka-dodaneni-2026-12-22.md` a běží jen v prohlížeči; zadané hodnoty se neposílají ani neměří.

## Spuštění

```bash
npm install
cp .env.example .env        # doplnit ANTHROPIC_API_KEY
npm run server              # API na portu 8787 (načte klíč z prostředí)
npm run dev                 # aplikace na http://localhost:5173
npm test                    # výpočty a server (místo modelu odpovídá místní náhražka)
npm run e2e                 # průchod aplikací v prohlížeči (Playwright)
npm run lint                # kontrola stylu a formátu (Biome)
npm run format              # totéž, s automatickou opravou
```

Při každém nahrání na GitHub proběhne kontrola stylu, typů, testy a sestavení
(`.github/workflows/ci.yml`).

Bez API klíče funguje nahrání, náhled odesílaného textu a ukázková smlouva.

## Měření návštěvnosti

Stránka nenačítá žádný měřicí skript třetí strany. Místo toho prohlížeč pošle na `/api/krok`
název kroku (`src/jadro/mereni.ts`), nejvýš jednou za načtení stránky, a server si přičte
jedničku k dennímu součtu (`server/mereni.ts`). Neukládá se adresa, čas ani nic o smlouvě.
Počítá se otevření úvodu, kroky 2–5, odeslání do AI, stažení PDF a také nahrání skenu nebo
jiného souboru než PDF (ukazuje poptávku po čtení skenů). Při vývoji (`npm run dev`) se neměří.

    npm run data -- kroky        # posledních 14 dní
    npm run data -- kroky 30     # posledních 30 dní

## Úložiště dat

Všechno, co server sbírá (statistiky, hodnocení, zájem, e-maily, hlášení o chybách anonymizace
a přehledy pojistných podmínek ke schválení), jde přes `server/sklad.ts`:

- s proměnnou `DATABASE_URL` do Postgresu, do jedné tabulky `zaznamy` (druh + JSON); tabulka se
  vytvoří sama při prvním zápisu,
- bez ní do souborů ve složce `data/`, což stačí na vývoj u sebe.

Záznamy záměrně nemají pořadové číslo ani čas uložení, aby nešlo spojit dva záznamy od jednoho
člověka (třeba statistiku a e-mail).

Práce s daty:

```bash
npm run data -- pocty                              # kolik je čeho
npm run data -- export statistika > kontroly.jsonl # jeden JSON na řádek, pro rozbor
npm run data -- podminky                           # přehledy podmínek uloží do data/ke-schvaleni/
npm run data -- smaz-email nekdo@example.com       # výmaz e-mailu na žádost
npm run uniky                                      # souhrn hlášení o chybách anonymizace
```

Když chcete číst z ostré databáze u sebe, dejte do `.env` veřejnou adresu databáze z Railway.

## Nasazení na Railway

Jedna služba vydává web i API (`server/web.ts` vydává sestavenou složku `dist/`).

1. Na railway.com vytvořte projekt z GitHub repozitáře, větev `main`.
2. V projektu přidejte databázi: New → Database → PostgreSQL. V nastavení projektu zvolte evropský region.
3. U služby s aplikací nastavte proměnné:
   - `ANTHROPIC_API_KEY` – klíč z Claude Console,
   - `DATABASE_URL` – odkaz na proměnnou databáze: `${{Postgres.DATABASE_URL}}`,
   - `HLAVICKA_ADRESY=x-real-ip` – hlavička, do které Railway zapisuje adresu návštěvníka (pro limity),
   - volitelně `SENTRY_DSN`, `UNIKY_WEBHOOK`, `SLACK_WEBHOOK`, `MODEL`, limity.
4. Railway sám spustí `npm run build` a `npm start`. Port si server vezme z proměnné `PORT`.
5. V Settings → Networking vygenerujte adresu nebo připojte vlastní doménu.
6. V Claude Console nastavte měsíční limit útraty.

Doménu je dobré vést přes Cloudflare (zapnutá proxy), který odfiltruje roboty a útoky dřív, než
dojdou na server.

## PDF report

Tlačítko „Stáhnout výsledek (PDF)“ sestaví soubor přímo v prohlížeči (`src/zivotni/report-pdf.ts`,
knihovna pdf-lib). Na server se kvůli němu nic neposílá. Knihovna a písma Geist
(`src/jadro/pisma/`, licence OFL) se načtou až při prvním kliknutí. Texty sdílí s obrazovkou přes
`src/zivotni/report-texty.ts`, takže se report a výsledek na webu nerozejdou.

## Ochrana proti zneužití a hlášení chyb

- `server/limity.ts` omezuje počet požadavků z jedné adresy (výchozí: 3 smlouvy za hodinu a 10 za den,
  pojistné podmínky 3 za hodinu) a drží denní strop volání modelu za celý server (výchozí 300).
  Hodnoty jdou změnit proměnnými `LIMIT_SMLUV_HODINA`, `LIMIT_SMLUV_DEN` a `DENNI_STROP`.
  Adresy jsou jen v paměti, nikam se nezapisují.
- `HLAVICKA_ADRESY` říká, ze které hlavičky se bere adresa návštěvníka pro limity. Na Railway je to
  `x-real-ip`; ověřeno i s Cloudflare před Railway, kde v X-Forwarded-For adresa návštěvníka není.
  Nastavujte ji jen tam, kde hlavičku přepisuje sám hosting.
- Pro jiný hosting je tu `ZA_PROXY`: říká, kolik důvěryhodných proxy stojí před serverem (`1` jen hosting, `2` Cloudflare
  a hosting). Adresa uživatele se bere z hlavičky X-Forwarded-For od konce, protože začátek
  hlavičky si může odesílatel vymyslet. Bez nastavení by všichni uživatelé sdíleli jeden limit;
  s příliš vysokým číslem by šel limit obejít.
- Server posílá bezpečnostní hlavičky (`server/web.ts`): stránka smí načítat skripty a posílat
  data jen na vlastní adresu, nejde vložit do cizí stránky a prohlížeč si pamatuje HTTPS.
  API přijímá jen JSON a nesmyslné požadavky se do denního stropu nepočítají.
- Vedle toho nastavte měsíční limit útraty přímo v Claude Console; to je jediná pojistka, kterou
  nejde obejít chybou v našem kódu.
- S proměnnou `SENTRY_DSN` server hlásí chyby do Sentry (`server/chyby.ts`). Posílá se jen chyba,
  bez těla požadavku, hlaviček a adresy uživatele.
- S proměnnou `SLACK_WEBHOOK` (adresa příchozího webhooku Slacku) server posílá krátké zprávy
  (`server/slack.ts`): když někdo nahraje smlouvu, při 80 % a při vyčerpání denního stropu volání
  modelu a když někdo narazí na limit z jedné adresy. Zprávy obsahují jen název události a počty.
  Které kroky se oznamují, určuje `SLACK_KROKY` (výchozí `nahrani`; například `nahrani,vysledek`,
  prázdná hodnota oznámení kroků vypne). Do kanálu jde nejvýš 30 zpráv za hodinu.

## Odložené úkoly

- Webhook pro hlášení úniků do Slacku: kód je hotový, stačí vytvořit příchozí webhook a nastavit `UNIKY_WEBHOOK`.
- Čtení fotek a skenů smluv (OCR v prohlížeči).
- Stránku `soukromi.html` a odpovědi v častých otázkách projít s právníkem před veřejným spuštěním.
- Investiční pojištění: orientační naspořená hodnota. Dohodnutá podoba: (1) jistá čísla ze smlouvy –
  kolik je dosud zaplaceno a kolik z toho šlo na rizika a kolik do investic; (2) orientační rozpětí
  dnešní hodnoty s upozorněním, že neznáme poplatky, výnosy fondů ani změny v průběhu a že odkupné
  bývá nižší; (3) pole „Hodnota z výpisu“, po jehož vyplnění se ukáže přesné srovnání zaplaceno ×
  naspořeno. Model by musel nově číst investiční pojistné, mimořádné vklady a fondy (ověřit na
  2–3 skutečných smlouvách). Bez doporučení typu „zrušte to“; texty dát právníkovi.

## Co tato verze neumí

- Nečte naskenované smlouvy ani fotky.
- Výluky a omezení z pojistných podmínek ukazuje jen u produktů v `data/produkty` (zatím Generali Bel Mondo 20, verze 0006). U ostatních hodnotí jen výši a strukturu krytí.
- Neporovnává ceny s jinými pojišťovnami.

## Údržba

Parametry státních dávek v `src/zivotni/params.ts` platí pro rok 2026 a je potřeba je jednou ročně aktualizovat.

## Volba modelu a porovnání modelů

Server čte model z proměnné `MODEL` v `.env` (výchozí `claude-sonnet-5-5`).

Jak ověřit, že levnější model čte smlouvy stejně dobře:

1. Spusť aplikaci lokálně (`npm run server`, `npm run dev`) s výchozím modelem a nahraj smlouvu.
2. V kroku 2 klikni na **Stáhnout text**, v kroku 3 zkontroluj a oprav čísla a klikni na **Stáhnout jako JSON**. Tlačítka jsou vidět jen při lokálním vývoji.
3. Oba soubory ulož do složky `vzorky/` (je v `.gitignore`, do repozitáře se nedostane).
4. Spusť `npm run porovnej -- vzorky/smlouva.txt vzorky/smlouva.json`.

Skript pošle text postupně všem třem modelům a u každého vypíše rozdíly proti správnému výsledku, dobu, počet tokenů a odhad ceny. Konkrétní modely lze vyjmenovat za cestami k souborům.

## Učení z chyb anonymizace

Když anonymizace v prohlížeči nějaký osobní údaj přehlédne, dozvíme se o tom ze tří míst.
Nikdy se neukládá údaj sám, jen jeho typ, tvar (`Aaaa Aaaaaaaa`, `999999/9999`), popisek,
u kterého stál, a pojišťovna.

1. **Pojistka před odesláním (krok 2).** Po anonymizaci projde text druhá, hrubší kontrola
   (`podezrelaMista` v `src/jadro/uniky.ts`). Nic nemaže, jen nad textem upozorní, kolik míst
   stojí za kontrolu, a umí je zvýraznit.
2. **Uživatel (krok 2).** Po každém skrytí označeného textu se aplikace zeptá, co to bylo,
   a po kliknutí odešle hlášení (typ a tvar údaje, nikdy hodnotu). Odkaz „Nahlásit jiný problém“
   otevře dialog s pěti pevnými možnostmi a pošle jen zvolenou možnost, bez volného textu.
3. **AI (krok 3).** Model při čtení smlouvy vrací i seznam osobních údajů, které v textu zůstaly
   (typ a popisek, ne hodnotu). Server ho uloží a uživateli se v kroku 3 zobrazí upozornění.
   V tu chvíli už údaj do AI odešel; slouží to k opravě, ne k ochraně té jedné smlouvy.

Hlášení se připisují do `data/uniky/hlaseni.jsonl` (proměnná `UNIKY`). Když je nastavená
`UNIKY_WEBHOOK` (například příchozí webhook Slacku), přijde o každém hlášení hned zpráva.
Souhrn podle pojišťovny a typu údaje vypíše `npm run uniky`.

Postup opravy: podle tvaru a popisku napsat vymyšlený řádek, který chybu napodobí, přidat ho
do `tests/redact.test.ts`, opravit pravidlo v `src/jadro/redact.ts`. Test v sadě zůstává.

## Anonymní statistiky

V kroku 4 je přepínač „Přispět anonymně do statistik“. Je zapnutý, uživatel ho může vypnout
a přímo pod ním si rozbalí přesný záznam, který se odešle. Když ho nechá zapnutý, po vyhodnocení
se jednou za smlouvu odešle souhrn na `/api/statistika` a server ho připíše na řádek do
`data/statistiky/kontroly.jsonl` (složku jde změnit proměnnou `STATISTIKY`).

Záznam (`src/zivotni/statistika.ts`) obsahuje pojišťovnu, produkt, rok sjednání, jednotlivá
pojištění se zaokrouhlenou částkou a pojistným, výsledek hodnocení a hrubá pásma: věk, příjem,
výdaje, dluhy a rezervy. Místo data je jen měsíc. Neukládá se adresa IP a záznam nejde spojit
s hodnocením ani s e-mailem z dotazníku. Server uloží jen pole, která projdou schématem; cokoli
navíc zahodí.

Soubor je jeden záznam JSON na řádek, takže se dá rovnou načíst třeba v Pythonu
(`pandas.read_json(..., lines=True)`).
