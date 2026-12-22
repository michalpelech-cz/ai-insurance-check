/**
 * Formulář kalkulačky dodanění; do článku se vkládá na místo značky [KALKULACKA_DODANENI].
 * Výpočet a výsledek obstarává src/kalkulacka/formular.ts, vše jen v prohlížeči.
 */

export const ZNACKA_KALKULACKY = "[KALKULACKA_DODANENI]";

const volba = (jmeno: string, hodnota: string, text: string, vybrano = false) =>
  `<label class="kd-radio"><input type="radio" name="${jmeno}" value="${hodnota}"${vybrano ? " checked" : ""} /><span>${text}</span></label>`;

export const KALKULACKA_DODANENI = `<section class="kd" id="kalkulacka-dodaneni" aria-label="Orientační kalkulačka dodanění">
            <p class="kd-private"><i data-i="lock" data-s="16"></i>Počítá se jen ve vašem prohlížeči. Zadaná čísla se nikam neodesílají.</p>
            <form class="kd-form" novalidate>
              <fieldset class="kd-field">
                <legend>Kdy byla smlouva uzavřena</legend>
                ${volba("uzavreni", "do2023", "Do 31. 12. 2023")}
                ${volba("uzavreni", "od2024", "Od 1. 1. 2024")}
              </fieldset>
              <div class="kd-row">
                <div class="kd-field">
                  <label for="kd-mesice">Doba trvání smlouvy (měsíce)</label>
                  <input id="kd-mesice" name="mesice" type="number" inputmode="numeric" min="0" max="600" step="1" />
                  <details class="kd-help">
                    <summary>Spočítat z dat</summary>
                    <div class="kd-help-body">
                      <label for="kd-vznik">Vznik smlouvy</label>
                      <input id="kd-vznik" name="vznik" type="date" />
                      <label for="kd-zruseni">Zrušení smlouvy</label>
                      <input id="kd-zruseni" name="zruseni" type="date" />
                    </div>
                  </details>
                </div>
                <div class="kd-field">
                  <label for="kd-vek">Váš věk v roce zrušení</label>
                  <input id="kd-vek" name="vek" type="number" inputmode="numeric" min="18" max="100" step="1" />
                </div>
              </div>
              <fieldset class="kd-field">
                <legend>Situace</legend>
                ${volba("situace", "vypoved", "Předčasná výpověď nebo výplata odkupného", true)}
                ${volba("situace", "prevod", "Převod celého odkupného na jinou daňově podporovanou smlouvu životního pojištění")}
                ${volba("situace", "invalidita3", "Invalidita třetího stupně")}
                ${volba("situace", "smrt", "Smrt pojištěného")}
              </fieldset>
              <fieldset class="kd-field">
                <legend>Odečítali jste si pojistné od základu daně?</legend>
                ${volba("maOdpocty", "ano", "Ano")}
                ${volba("maOdpocty", "ne", "Ne", true)}
                <div class="kd-amount" data-pro="maOdpocty" hidden>
                  <label for="kd-odpocty">Součet odpočtů za posledních 10 zdaňovacích období (Kč)</label>
                  <input id="kd-odpocty" name="odpocty" type="text" inputmode="numeric" autocomplete="off" />
                  <details class="kd-help">
                    <summary>Spočítat z ročního odpočtu</summary>
                    <div class="kd-help-body">
                      <label for="kd-rocne">Roční odpočet (Kč)</label>
                      <input id="kd-rocne" name="rocne" type="text" inputmode="numeric" autocomplete="off" />
                      <label for="kd-let">Počet let (nejvýše 10)</label>
                      <input id="kd-let" name="let" type="number" inputmode="numeric" min="1" max="10" step="1" />
                    </div>
                  </details>
                  <p class="kd-hint">Limit odpočtu je od roku 2024 nejvýše 48 000 Kč ročně, dříve 24 000 Kč.</p>
                </div>
              </fieldset>
              <fieldset class="kd-field">
                <legend>Přispíval vám na smlouvu zaměstnavatel?</legend>
                ${volba("maPrispevky", "ano", "Ano")}
                ${volba("maPrispevky", "ne", "Ne", true)}
                <div class="kd-amount" data-pro="maPrispevky" hidden>
                  <label for="kd-prispevky">Osvobozené příspěvky za letošní rok a 10 předcházejících let (Kč)</label>
                  <input id="kd-prispevky" name="prispevky" type="text" inputmode="numeric" autocomplete="off" />
                  <p class="kd-hint">Osvobozeno je nejvýše 50 000 Kč ročně, společně s dalšími produkty spoření na stáří.</p>
                </div>
              </fieldset>
              <fieldset class="kd-field">
                <legend>Orientační sazba daně</legend>
                ${volba("sazba", "15", "15 %", true)}
                ${volba("sazba", "23", "23 % (základ daně nad 36násobek průměrné mzdy)")}
              </fieldset>
              <p class="kd-error" role="alert" hidden></p>
              <button type="submit" class="kd-submit">Spočítat</button>
            </form>
            <div class="kd-result" aria-live="polite" hidden></div>
            <p class="kd-disclaimer">Výpočet je orientační a vychází ze zadaných údajů. Jde o obecný přehled, ne o právní, daňovou ani finanční radu. Rozhoduje vaše konkrétní smlouva, pojistné podmínky a aktuální znění zákona; v nejasných případech se obraťte na daňového poradce nebo finanční úřad.</p>
            <noscript><p class="kd-hint">Kalkulačka potřebuje zapnutý JavaScript.</p></noscript>
          </section>`;
