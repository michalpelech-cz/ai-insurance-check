# Schéma: Rozpad platby u IŽP

- **Projekt:** Finkontrolka (finkontrolka.cz) – ne NALADA
- **Cílová URL:** `/pruvodce/investicni-zivotni-pojisteni`
- **Místo vložení:** Uvnitř H2 „Jak se platba dělí: rizika, poplatky a investice“, hned za odrážkový seznam tří míst (před odstavec „Poměr se liší smlouvu od smlouvy“).
- **figcaption:** „Jak se dělí platba u investičního životního pojištění a co z ní zbude při předčasném ukončení. Poměr najdete ve své smlouvě a sazebníku.“
- **aria-label:** „Platba IŽP se dělí na rizika, poplatky a investice; z investic vzniká hodnota účtu a z ní odkupné“
- **Zdroje čísel (z textu článku):** § 2842 OZ; MF Tipy a návody – pojištění

> Pravidla: žádné nové částky ani lhůty mimo článek, žádné názvy pojišťoven, žádné sliby úspor ani výnosů. Pod schématem ponechat odkaz na disclaimer článku („obecný přehled, ne právní, daňová ani finanční rada“).

## Mermaid předloha (jen jako předloha, na produkci NEpoužívat mermaid.js)

```mermaid
flowchart TD
    P[Měsíční platba] --> R[Krytí rizik]
    P --> F[Poplatky dle sazebníku]
    P --> I[Investice do fondů]
    I --> U[Hodnota vašeho účtu]
    U --> O[Odkupné při předčasném ukončení:<br/>může být nižší než hodnota účtu]
    O --> L[Nárok: běžné pojistné za min. 2 roky<br/>výše na žádost do 1 měsíce<br/>výplata do 3 měsíců od žádosti]
```

## Uzly a větve

Platba → Krytí rizik | Poplatky (dle sazebníku) | Investice do fondů → Hodnota účtu → Odkupné (může být nižší než hodnota účtu – MF) → nárok po 2 letech běžného pojistného, sdělení výše do 1 měsíce, výplata do 3 měsíců (§ 2842 OZ).
Pod schématem malý box „Ve výpisu najděte tři čísla: celkem zaplaceno / z toho rizika a poplatky / dnes na účtu“ (text je v článku).

## Mobil

Tři větve jako tři řádky pod sebou, pak šipka dolů na Hodnotu účtu a Odkupné.
