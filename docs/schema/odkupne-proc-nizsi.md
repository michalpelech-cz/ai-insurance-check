# Schéma: Proč může být odkupné nižší

- **Projekt:** Finkontrolka (finkontrolka.cz) – ne NALADA
- **Cílová URL:** `/pruvodce/odkupne-zivotni-pojisteni`
- **Místo vložení:** Uvnitř H2 „Proč může být odkupné nižší“, hned pod úvodní větu, nad odrážky.
- **figcaption:** „Proč může být odkupné nižší než součet zaplaceného pojistného. Důvody podle Ministerstva financí.“
- **aria-label:** „Zaplacené pojistné se zmenšuje o rizika a poplatky, počáteční náklady, srážky při předčasném zrušení a kolísání investic“
- **Zdroje čísel (z textu článku):** MF Tipy a návody – pojištění; ČNB Deset věcí

> Pravidla: žádné nové částky ani lhůty mimo článek, žádné názvy pojišťoven, žádné sliby úspor ani výnosů. Pod schématem ponechat odkaz na disclaimer článku („obecný přehled, ne právní, daňová ani finanční rada“).

## Mermaid předloha (jen jako předloha, na produkci NEpoužívat mermaid.js)

```mermaid
flowchart TD
    Z[Součet zaplaceného pojistného] --> M1[− krytí rizik a poplatky<br/>ochrana, kterou jste měli]
    M1 --> M2[− počáteční náklady<br/>placené předem]
    M2 --> M3[± kolísání investic<br/>zhodnocení není garantované]
    M3 --> U[Hodnota účtu]
    U --> M4[− při předčasném zrušení<br/>může být vyplaceno méně]
    M4 --> O[Odkupné]
```

## Uzly a větve

Zaplacené pojistné → − rizika a poplatky → − počáteční náklady → ± kolísání investic → Hodnota účtu → − předčasné zrušení → Odkupné. Bez čísel a procent (článek žádné neuvádí). Pod schéma krátká poznámka: u rizikového pojištění odkupné zpravidla nevzniká – odkaz na /pruvodce/rizikove-vs-investicni-zivotni-pojisteni.

## Mobil

„Vodopád“ jako svislý seznam ubývajících pruhů (bez skutečných délek – jen ilustrační zužování), max šířka 100 %.
