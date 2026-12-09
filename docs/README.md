# Finkontrolka: SEO a obsah (docs)

Stav k 9. 12. 2026.

- `seo/seo-navrh-2026-12-09.md`: SEO/AEO audit webu a plán úprav.
- `seo/zadani-copywriter-2026-12-09.md`: zadání článků, pravidla pro finanční obsah a Michalova rozhodnutí.
- `seo/seo-kontrola-clanku-2026-12-09.md`: SEO kontrola článků (kanibalizace s homepage, JSON-LD osnova, ověření citací).
- `clanky/`: tři články v Markdownu (URL, title, meta, H1, text, FAQ, zdroje).

Pozn.: Články jsou finální verze z 9. 12. Upozornění na krátkou pojistnou dobu a investiční složku se doplní, až Michal ověří, že jsou v produkci. Ukázkový příklad v článku o kontrole přebírá čísla z ukázky na homepage, takže při její změně je potřeba upravit i článek.

## Aktualizace 9. 12. 2026: sekce „Ve zkratce“ a kategorie

- Do všech tří článků v `clanky/` přibyla sekce **Ve zkratce** (3–4 věty shrnující obsah článku). Je umístěná hned za úvodním odstavcem pod H1, před CTA blokem a před prvním H2.
- Do bloku **Metadata** každého článku přibyly řádky `Kategorie: Životní pojištění`, `Sekce: Průvodce` a `Doporučená URL: /pruvodce/<slug>`. Původní URL, title, meta a H1 se nemění.
- Doporučení ke struktuře webu:
  - Sekce se jmenuje **Průvodce** a má adresu `/pruvodce` (rozcestník), jednotlivé texty `/pruvodce/<slug>`.
  - Kategorie **Životní pojištění** zatím jen jako štítek nebo v drobečkové navigaci (Průvodce › Životní pojištění). Samostatnou stránku kategorie ani kategorii v URL nedělat, dokud nebude zhruba 5 a víc článků nebo nepřibude druhý produkt.
  - Na homepage malý blok se třemi kartami článků pod nástrojem (za ukázkou výsledku, před FAQ nebo za ním), aby nástroj nesjel níž.
  - Jako text odkazu použít skutečný název článku, ne „Číst více“.
