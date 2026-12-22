# Schéma: Jak probíhá anonymní kontrola

- **Projekt:** Finkontrolka (finkontrolka.cz) – ne NALADA
- **Cílová URL:** `/pruvodce/kontrola-zivotniho-pojisteni`
- **Místo vložení:** Na začátek H2 „Jak projít smlouvu s Finkontrolkou“ (pod H2 „Proč kontrolovat anonymně“). Má smysl: odpovídá na hlavní obavu (osobní údaje) a vede do nástroje.
- **figcaption:** „Jak probíhá anonymní kontrola: osobní údaje se odstraní ve vašem prohlížeči ještě před odesláním.“
- **aria-label:** „Čtyři kroky: nahrát PDF, odstranění údajů v prohlížeči, kontrola textu a odeslání, výsledek“
- **Zdroje čísel (z textu článku):** text článku (sekce Proč kontrolovat anonymně / Jak projít smlouvu)

> Pravidla: žádné nové částky ani lhůty mimo článek, žádné názvy pojišťoven, žádné sliby úspor ani výnosů. Pod schématem ponechat odkaz na disclaimer článku („obecný přehled, ne právní, daňová ani finanční rada“).

## Mermaid předloha (jen jako předloha, na produkci NEpoužívat mermaid.js)

```mermaid
flowchart LR
    K1[1. Nahrajete PDF smlouvy<br/>bez registrace] --> K2[2. Osobní údaje se odstraní<br/>ve vašem prohlížeči<br/>z rodného čísla jen věk a pohlaví]
    K2 --> K3[3. Text si prohlédnete<br/>můžete skrýt další údaje<br/>odejde až po kliknutí]
    K3 --> K4[4. Výsledek: každé riziko<br/>vs. minimum a optimum<br/>ke stažení v PDF]
```

## Uzly a větve

1 Nahrání PDF (bez registrace; zatím jen PDF, ne fotky/skeny) → 2 anonymizace v prohlížeči → 3 náhled a odeslání po kliknutí (AI dostane jen text bez osobních údajů; odpovědi o příjmu/výdajích se počítají v prohlížeči) → 4 výsledek, stažení PDF. CTA pod schématem: /#nahrat.

## Mobil

Na desktopu 4 kroky v řadě, na mobilu svisle s číslovanými kroužky.
