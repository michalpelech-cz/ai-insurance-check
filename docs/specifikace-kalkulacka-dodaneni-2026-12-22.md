# Specifikace: Kalkulačka dodanění životního pojištění (Finkontrolka)

Datum: 22. 12. 2026 · Projekt: finkontrolka.cz (ne NALADA)
Umístění: `/pruvodce/zruseni-zivotniho-pojisteni-a-dodaneni`, kotva `#kalkulacka-dodaneni`, nahrazuje placeholder `[KALKULACKA_DODANENI]`.

## Zásady
- Běží čistě v prohlížeči, žádná data se neodesílají na server ani do analytiky (žádné hodnoty polí v eventech).
- Výsledek je orientační, nikdy ne daňová rada.
- Bez názvů pojišťoven, bez slibů úspor.

## Vstupy
| # | Pole | Typ | Hodnoty / validace |
|---|------|-----|--------------------|
| 1 | Kdy byla smlouva uzavřena | radio | `do 31. 12. 2023` (limit 60 měsíců) / `od 1. 1. 2024` (limit 120 měsíců) |
| 2 | Doba trvání smlouvy | číslo (měsíce) nebo datum vzniku + datum zrušení | 0–600; při zadání dat se počítají celé kalendářní měsíce |
| 3 | Věk pojistníka v roce zrušení | číslo | 18–100 |
| 4 | Situace | radio | `předčasná výpověď / výplata odkupného` / `převod celého odkupného na jinou daňově podporovanou smlouvu ŽP` / `invalidita 3. stupně` / `smrt pojištěného` (informativní) |
| 5 | Vlastní uplatněné odpočty za bezprostředně předcházejících 10 zdaňovacích období (Kč) | Ano/Ne + částka | ≥ 0; pomocník „roční odpočet × počet let (max. 10)“, max. 48 000 Kč/rok (od 2024; dříve 24 000 Kč) – jen upozornění, ne tvrdý limit |
| 6 | Osvobozené příspěvky zaměstnavatele za běžný rok + 10 předcházejících let (Kč) | Ano/Ne + částka | ≥ 0; upozornění na limit 50 000 Kč/rok (§ 6 odst. 9 písm. m, společně s dalšími produkty) |
| 7 | Orientační sazba daně | radio | `15 %` (předvoleno) / `23 %` (základ daně nad 36násobek průměrné mzdy) |

## Logika
```
limit = rok == "do2023" ? 60 : 120
if situace in [prevod, invalidita3, smrt] -> NEDODANUJE (0 Kč)
else if vek >= 60 && doba >= limit -> NEDODANUJE (podmínky splněny; výplata nastala až po splnění)
else:
  p10 = odpocty            // příjem podle § 10
  p6  = prispevky          // příjem podle § 6
  dan = round((p10 + p6) * sazba)
```
**Daňové přiznání:**
- `p6 > 0` → podává se vždy (§ 38g odst. 5); zrušení oznámit zaměstnavateli do konce kalendářního měsíce, ve kterém nastalo (§ 15b).
- `p6 == 0` a `p10 > 20 000` → u zaměstnance vzniká povinnost podat DP (§ 38g odst. 2; limit platí pro součet příjmů § 7–10 – zobrazit poznámku, že se započítávají i jiné takové příjmy).
- `p6 == 0` a `p10 <= 20 000` → povinnost podat DP kvůli dodanění samostatně nevzniká, ale pozor na další příjmy.

## Výstup
1. Stavový štítek: „Dodanění se vás pravděpodobně netýká“ / „Pravděpodobně vzniká povinnost dodanit“.
2. Rozpad: příjem § 10, příjem § 6, orientační daň (Kč, formát `1 234 Kč` s pevnou mezerou).
3. Verdikt k daňovému přiznání a oznámení zaměstnavateli.
4. Poznámky k okrajovým případům (viz níže).
5. Disclaimer (povinný, vždy viditelný).
6. CTA: „Zkontrolujte svou smlouvu“ → `/#nahrat`.

## Okrajové případy
- Za rok zrušení už nelze odpočet uplatnit (§ 15 odst. 6 / § 15b).
- Na hranici 15 %/23 %: vyšší sazbou se daní jen část základu nad 36násobkem průměrné mzdy – kalkulačka počítá jednou sazbou, zobrazit upozornění.
- Částečný výběr / změna smlouvy, která porušuje podmínky (§ 15a), se posuzuje jako zrušení – zobrazit poznámku.
- Převod jen části odkupného nebo převod na jiný produkt než daňově podporovanou smlouvu ŽP (např. DIP) – výjimka nemusí platit, doporučit ověření.
- Prázdné/nulové odpočty i příspěvky → 0 Kč, text „Pokud jste odpočty neuplatňovali a zaměstnavatel nepřispíval, není co dodaňovat“.
- Věk ≥ 60, ale doba < limit (nebo naopak) → dodanění vzniká.

## Disclaimer (text)
*Výpočet je orientační a vychází ze zadaných údajů. Jde o obecný přehled, ne o právní, daňovou ani finanční radu. Rozhoduje vaše konkrétní smlouva, pojistné podmínky a aktuální znění zákona; v nejasných případech se obraťte na daňového poradce nebo finanční úřad.*

## Zdroje
- Zákon č. 586/1992 Sb., o daních z příjmů – § 6 odst. 9 písm. m), § 15 odst. 6, § 15a, § 15b, § 16, § 38g: https://www.zakonyprolidi.cz/cs/1992-586
- Zákon č. 462/2023 Sb. (konsolidační balíček, změny od 1. 1. 2024): https://www.zakonyprolidi.cz/cs/2023-462
- Finanční správa – daňové přiznání a dodanění: https://financnisprava.gov.cz/

## Akceptační testy
| Vstup | Očekávaný výsledek |
|---|---|
| od 2024, 130 měs., věk 61, výpověď, odpočty 200 000 | Nedodaňuje se |
| od 2024, 70 měs., věk 61, výpověď, odpočty 150 000, sazba 15 % | p10 150 000, daň 22 500 Kč, DP ano (> 20 000) |
| do 2023, 40 měs., věk 45, výpověď, odpočty 10 000, příspěvky 30 000 | daň 6 000 Kč, DP vždy + oznámit zaměstnavateli |
| jakékoli, převod na jinou daňově podporovanou ŽP | Nedodaňuje se |
| odpočty 15 000, příspěvky 0 | daň 2 250 Kč, DP samostatně nevzniká (≤ 20 000) |
