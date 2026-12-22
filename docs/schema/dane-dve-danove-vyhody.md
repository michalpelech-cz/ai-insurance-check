# Schéma: Dvě daňové výhody životního pojištění

- **Projekt:** Finkontrolka (finkontrolka.cz) – ne NALADA
- **Cílová URL:** `/pruvodce/zivotni-pojisteni-a-dane`
- **Místo vložení:** Na konec H2 „Kolik lze odečíst“ (před H2 „Rizikové a investiční životní pojištění a daně“). Pozn.: údaj 50 000 Kč a lhůta 15. února jsou v doplňku dane-doplneni.md – schéma nasadit až současně s ním.
- **figcaption:** „Dvě daňové výhody: vlastní odpočet pojistného a osvobozený příspěvek zaměstnavatele. Limity platí společně pro všechny produkty spoření na stáří a pojištění dlouhodobé péče.“
- **aria-label:** „Srovnání vlastního odpočtu do 48 000 Kč ročně a příspěvku zaměstnavatele do 50 000 Kč ročně“
- **Zdroje čísel (z textu článku):** § 15 odst. 6, § 6 odst. 9 písm. m), § 38ch, § 38k, § 38l ZDP

> Pravidla: žádné nové částky ani lhůty mimo článek, žádné názvy pojišťoven, žádné sliby úspor ani výnosů. Pod schématem ponechat odkaz na disclaimer článku („obecný přehled, ne právní, daňová ani finanční rada“).

## Mermaid předloha (jen jako předloha, na produkci NEpoužívat mermaid.js)

```mermaid
flowchart TD
    subgraph V[Vlastní odpočet · § 15]
      V1[Platíte pojistné sami] --> V2[Odpočet od základu daně<br/>max. 48 000 Kč za rok<br/>společně za všechny produkty]
      V2 --> V3{Jak uplatnit}
      V3 --> V4[Roční zúčtování u zaměstnavatele:<br/>potvrzení pojišťovny do 15. února]
      V3 --> V5[Vlastní daňové přiznání:<br/>potvrzení jako příloha]
    end
    subgraph Z[Příspěvek zaměstnavatele · § 6]
      Z1[Přispívá zaměstnavatel] --> Z2[Osvobozeno od daně<br/>max. 50 000 Kč za rok<br/>společně za všechny produkty]
    end
    V2 -.-> X[Při předčasném zrušení se dodaňuje<br/>§ 10 a § 6 – viz průvodce o dodanění]
    Z2 -.-> X
```

## Uzly a větve

Sloupec A „Vlastní odpočet (§ 15)“: platíte sami → odpočet od základu daně max. 48 000 Kč/rok (společně za všechny produkty spoření na stáří a pojištění dlouhodobé péče, § 15 odst. 6) → doložení: roční zúčtování (potvrzení do 15. února, § 38ch odst. 1, § 38k odst. 5) nebo vlastní DP (potvrzení jako příloha, § 38l odst. 1 písm. j)).
Sloupec B „Příspěvek zaměstnavatele (§ 6)“: osvobozeno max. 50 000 Kč/rok společně (§ 6 odst. 9 písm. m)).
Spodní pruh: při předčasném zrušení dodanění (§ 10 / § 6) → odkaz /pruvodce/zruseni-zivotniho-pojisteni-a-dodaneni.
Upozornění v textu karty: jde o odpočet ze základu daně, ne slevu na dani.

## Mobil

Dva sloupce vedle sebe na desktopu, na mobilu pod sebou (A, pak B), spodní pruh přes celou šířku.
