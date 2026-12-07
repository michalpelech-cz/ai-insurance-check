# Kontrola životního pojištění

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

Panel „Pomohla vám kontrola?“ posílá na `/api/ohlas` (`server/ohlasy.ts`) hodnocení 1–5 a zájem o další typy kontrol. Ukládají se do `data/ohlasy/` (mimo git; složku lze změnit proměnnou `OHLASY`) jako řádky JSON jen s datem, bez adresy IP a bez vazby na smlouvu. Nepovinný e-mail jde do zvláštního souboru `emaily.jsonl`. E-mail je osobní údaj: smí se použít jen k oznámení o spuštění vybraných kontrol a na žádost se musí smazat.

## Uspořádání kódu

- `src/jadro/` je společné pro každý typ dokumentu: čtení PDF, anonymizace, náhled odesílaného textu, pomocné funkce.
- `src/zivotni/` je modul životního pojištění: struktura smlouvy, otázky, pravidla hodnocení a obrazovky kroků 3–5.
- `index.html` je statická homepage (obsah pro vyhledávače) a kostra kroků; `src/main.ts` přepíná kroky přes History API a drží stav jen v paměti stránky.
- Vzhled vychází z `design/kontrola-pojisteni.pen`.

## Spuštění

```bash
npm install
cp .env.example .env        # doplnit ANTHROPIC_API_KEY
npm run server              # API na portu 8787 (načte klíč z prostředí)
npm run dev                 # aplikace na http://localhost:5173
npm test
```

Bez API klíče funguje nahrání, náhled odesílaného textu a ukázková smlouva.

## Co tato verze neumí

- Nečte naskenované smlouvy.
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
