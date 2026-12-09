# Brief: krok 2, nápověda ke skrývání textu (9. 12. 2026)

Zdroj pravdy: `design/kontrola-pojisteni.pen`, frame
`Kontrola – Soustředěný režim (krok 2)`. Stejný výpis je na plátně v
`Brief pro vývoj` → „Změny z 8. 12.“, bod 9.

## Proč

Uživatel teď nemá jak zjistit, že může v textu cokoli označit a skrýt před
AI. Funkci proto skoro nikdo nepoužije.

## Úpravy

1. **Popis pod nadpisem** „Tohle je vše, co uvidí AI.“ končí novou větou:
   „Cokoli dalšího můžete myší označit a skrýt.“
2. **Nápovědní pruh** mezi horní lištou (hledání, rychlá kontrola, Skrýt
   označené) a textem smlouvy:
   - podklad `#EEF4FF`, spodní linka `#D5E2FB`, padding 10 × 16 px,
   - ikona lucide `text-select`, 16 px, `#2F5BD3`,
   - tučně (13 px, 600): „Chcete skrýt ještě něco dalšího?“,
   - text (13 px): „Označte ho myší (na mobilu podržte prst) a klikněte na
     „Skrýt označené“.“,
   - vpravo odkaz „Rozumím“ (13 px, 500, `#2F5BD3`).

## Chování

- Pruh se zobrazí při prvním otevření kroku 2.
- Zmizí po kliknutí na „Rozumím“, nebo po prvním skrytí údaje. Tehdy ho
  nahradí pruh „Skryto. O jaký údaj šlo?“.
- Stav pamatovat jen v paměti stránky, ne v localStorage (služba nic
  neukládá).
- Na mobilu musí jít text označit podržením prstu. Plovoucí bublina
  „Skrýt označené“ se zobrazí i u výběru prstem.
