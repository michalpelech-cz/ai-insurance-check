# Schéma: Kam jde měsíční platba

- **Projekt:** Finkontrolka (finkontrolka.cz) – ne NALADA
- **Cílová URL:** `/pruvodce/rizikove-vs-investicni-zivotni-pojisteni`
- **Místo vložení:** Na začátek H2 „Přehled rozdílů: rizikové vs. investiční životní pojištění“ (nad tabulku).
- **figcaption:** „Kam jde měsíční platba u rizikového a u investičního životního pojištění. Poměr částí se liší podle smlouvy.“
- **aria-label:** „Dva sloupce: u rizikového pojištění jde platba na rizika a náklady, u investičního i do fondů“
- **Zdroje čísel (z textu článku):** § 2842, § 2843 OZ; § 15a odst. 3 ZDP; MF Tipy a návody; ČNB

> Pravidla: žádné nové částky ani lhůty mimo článek, žádné názvy pojišťoven, žádné sliby úspor ani výnosů. Pod schématem ponechat odkaz na disclaimer článku („obecný přehled, ne právní, daňová ani finanční rada“).

## Mermaid předloha (jen jako předloha, na produkci NEpoužívat mermaid.js)

```mermaid
flowchart TD
    subgraph R[Rizikové životní pojištění]
      R0[Měsíční platba] --> R1[Krytí rizik a náklady pojišťovny]
      R1 --> R2[Při ukončení: odkupné zpravidla nevzniká]
      R1 --> R3[Odpočet od základu daně: ne]
    end
    subgraph I[Investiční životní pojištění]
      I0[Měsíční platba] --> I1[Krytí rizik]
      I0 --> I2[Poplatky dle sazebníku<br/>vč. počátečních nákladů]
      I0 --> I3[Investice do fondů]
      I3 --> I4[Hodnota účtu kolísá<br/>výnos není zaručen<br/>investiční riziko nese pojistník]
      I4 --> I5[Při ukončení: odkupné<br/>při splnění podmínek]
    end
```

## Uzly a větve

Rizikové: platba → krytí rizik a náklady → odkupné zpravidla nevzniká (§ 2843 OZ) → odpočet ne (§ 15a odst. 3 ZDP).
Investiční: platba → (a) krytí rizik, (b) poplatky vč. počátečních nákladů, (c) investice do fondů → hodnota účtu kolísá, výnos nezaručen, riziko nese pojistník → odkupné při splnění podmínek (§ 2842 OZ).
Bez procent a bez hodnoticích nálepek (žádné „lepší/horší“).

## Mobil

Dva sloupce → na mobilu pod sebou; větve platby v investičním sloupci jako tři stejně široké řádky.
