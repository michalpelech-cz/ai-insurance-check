# Schéma: Musím při zrušení dodaňovat?

- **Projekt:** Finkontrolka (finkontrolka.cz) – ne NALADA
- **Cílová URL:** `/pruvodce/zruseni-zivotniho-pojisteni-a-dodaneni`
- **Místo vložení:** Na konec H2 „Kdy při zrušení životního pojištění musíte dodaňovat (smlouvy před vs. od roku 2024)“, těsně před H2 „Kalkulačka: kolik přibližně dodaníte“.
- **figcaption:** „Musím při zrušení životního pojištění dodaňovat? Orientační rozhodovací strom podle § 15b zákona o daních z příjmů.“
- **aria-label:** „Rozhodovací strom: zda se při předčasném zrušení životního pojištění dodaňuje“
- **Zdroje čísel (z textu článku):** § 15b odst. 1, 3, 4, 5; § 38g odst. 5 ZDP; zák. č. 462/2023 Sb. (vše citováno v článku)

> Pravidla: žádné nové částky ani lhůty mimo článek, žádné názvy pojišťoven, žádné sliby úspor ani výnosů. Pod schématem ponechat odkaz na disclaimer článku („obecný přehled, ne právní, daňová ani finanční rada“).

## Mermaid předloha (jen jako předloha, na produkci NEpoužívat mermaid.js)

```mermaid
flowchart TD
    A[Rušíte životní pojištění<br/>nebo z něj vybíráte peníze] --> B{Uplatňovali jste odpočet<br/>nebo přispíval zaměstnavatel<br/>v posledních 10 letech?}
    B -->|Ne| N1[Nemáte co dodaňovat]
    B -->|Ano| C{Splněny obě podmínky?<br/>věk: rok dosažení 60 let<br/>doba: 60 měs. smlouvy do 31. 12. 2023<br/>120 měs. smlouvy od 1. 1. 2024}
    C -->|Ano| N2[Nedodaňuje se]
    C -->|Ne| E{Výjimka?<br/>invalidita 3. stupně · smrt poplatníka<br/>přímý převod všech prostředků<br/>na produkt stejného druhu}
    E -->|Ano| N3[Nedodaňuje se]
    E -->|Ne| T[Dodaňuje se:<br/>vlastní odpočty za 10 předchozích období → § 10<br/>příspěvky zaměstnavatele za běžný rok + 10 let → § 6]
    T --> P[Při § 6: daňové přiznání vždy<br/>a oznámení zaměstnavateli do konce měsíce]
```

## Uzly a větve

1. Start: Rušíte ŽP nebo z něj vybíráte peníze
2. Otázka: odpočet / příspěvek zaměstnavatele za posledních 10 let? → Ne: „Nemáte co dodaňovat“
3. Otázka: věk (rok dosažení 60 let) + doba (60 měs. u smluv do 31. 12. 2023 / 120 měs. od 1. 1. 2024) obojí splněno? → Ano: „Nedodaňuje se“
4. Otázka: výjimka (invalidita 3. st., smrt poplatníka, přímý převod všech prostředků na produkt stejného druhu)? → Ano: „Nedodaňuje se“
5. Výsledek: Dodaňuje se — § 10 (vlastní odpočty, 10 předchozích období), § 6 (zaměstnavatel, běžný rok + 10 let)
6. Poznámka: při § 6 přiznání vždy (§ 38g odst. 5) + oznámení zaměstnavateli do konce kalendářního měsíce (§ 15b odst. 3)
(Zánik pojišťovny s vložením do 1 měsíce je v článku zmíněn – do schématu záměrně nedáváme, je to okrajový případ.)

## Mobil

Svislý tok, otázky jako karty s větvemi Ano/Ne pod sebou; „Nedodaňuje se“ výsledky jako zelené štítky vpravo na desktopu, na mobilu přímo pod otázkou. Pod schématem kotva na #kalkulacka-dodaneni.
