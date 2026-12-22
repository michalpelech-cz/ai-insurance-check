# Schéma: Způsoby ukončení a pořadí kroků

- **Projekt:** Finkontrolka (finkontrolka.cz) – ne NALADA
- **Cílová URL:** `/pruvodce/vypoved-zivotniho-pojisteni`
- **Místo vložení:** Schéma A (pořadí): na konec H2 „Proč nerušit starou smlouvu, dokud není přijatá nová“ místo/vedle číslovaného seznamu 4 kroků. Schéma B (cesty a lhůty): na začátek H2 „Výpověď životního pojištění a další způsoby ukončení: lhůty podle zákona“ nad tabulku.
- **figcaption:** „A: Jak zrušit životní pojištění, abyste nezůstali bez krytí. B: Cesty k ukončení smlouvy a jejich lhůty podle občanského zákoníku.“
- **aria-label:** „A: čtyři kroky – nová smlouva, přijetí, porovnání, výpověď staré. B: šest způsobů ukončení s lhůtami“
- **Zdroje čísel (z textu článku):** § 2802, 2804, 2805, 2807, 2808, 2838, 2842 OZ

> Pravidla: žádné nové částky ani lhůty mimo článek, žádné názvy pojišťoven, žádné sliby úspor ani výnosů. Pod schématem ponechat odkaz na disclaimer článku („obecný přehled, ne právní, daňová ani finanční rada“).

## Mermaid předloha (jen jako předloha, na produkci NEpoužívat mermaid.js)

```mermaid
flowchart LR
    A1[1. Sjednejte novou smlouvu] --> A2[2. Počkejte na přijetí<br/>a začátek platnosti]
    A2 --> A3[3. Porovnejte krytí<br/>výluky a čekací doby]
    A3 --> A4[4. Teprve pak vypovězte starou]
```

```mermaid

flowchart TD
    S[Chci smlouvu ukončit] --> B1[Výpověď do 2 měsíců od uzavření<br/>8denní výpovědní doba · § 2805 a)]
    S --> B2[Výpověď s běžným pojistným<br/>ke konci pojistného období<br/>doručit min. 6 týdnů předem · § 2807]
    S --> B3[Výpověď po oznámení pojistné události<br/>do 3 měsíců, měsíční výpovědní doba · § 2805 b)]
    S --> B4[Odstoupení do 30 dnů · § 2808 odst. 3]
    S --> B5[Dohoda s pojišťovnou · § 2802]
    S --> B6[Žádost o odkupné<br/>výplata do 3 měsíců, pojištění zaniká · § 2842]
    S -.-> X[Pozor: přestat platit není výpověď<br/>zánik až po upomínce a lhůtě min. 1 měsíc · § 2804]
```

## Uzly a větve

A: 4 kroky přesně podle číslovaného seznamu v článku.
B: 6 cest = 6 řádků tabulky v článku (§ 2805 a), § 2807, § 2805 b), § 2808 odst. 3, § 2802, § 2842) + varovný pruh „Neplacení není výpověď“ (§ 2804; u některých smluv přeměna na sníženou pojistnou částku, § 2838).
Lhůta odstoupení: v plném znění jen v tabulce článku (30 dnů od sdělení o uzavření obchodu na dálku / od sdělení podmínek) – v uzlu zkráceně „do 30 dnů“.

## Mobil

A: na mobilu svisle 1→4 (číslované kroužky). B: karty pod sebou, název cesty tučně, lhůta + paragraf menším písmem.
