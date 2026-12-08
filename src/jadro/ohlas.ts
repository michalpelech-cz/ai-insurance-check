import { $, esc, ikona } from "./dom";
import { CHYBELO, jeEmail, TEMATA } from "./ohlas-data";

const posli = (telo: object) =>
  fetch("/api/ohlas", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(telo) }).then(
    (r) => r.ok,
    () => false,
  );

/** Panel pod výsledkem: pomohla kontrola, sdílení odkazu a zájem o další kontroly. S kontrolou se nijak nespojuje. */
export function ohlasHtml(): string {
  return `<section class="feedback no-print" aria-labelledby="ohlas-nadpis">
    <div class="fb-head">
      <h2 id="ohlas-nadpis">Pomohla vám kontrola?</h2>
      <p>Pár kliknutí nám řekne, jestli máme službu rozšířit. Odpovědi nespojujeme s vaší smlouvou.</p>
    </div>
    <div class="fb-cols">
      <div class="fb-col rate">
        <div class="yes-no" role="group" aria-labelledby="ohlas-nadpis">
          <button type="button" data-pomohlo="ano" aria-pressed="false">${ikona("thumbs-up")}Ano</button>
          <button type="button" data-pomohlo="ne" aria-pressed="false">${ikona("thumbs-down")}Ne</button>
        </div>
        <div class="missing" id="co-chybelo" hidden>
          <p id="chybelo-nadpis">Co chybělo?</p>
          <div class="missing-chips" role="group" aria-labelledby="chybelo-nadpis">
            ${Object.entries(CHYBELO)
              .map(([klic, popis]) => `<button type="button" data-chybelo="${klic}" aria-pressed="false">${esc(popis)}</button>`)
              .join("")}
          </div>
        </div>
        <p class="fb-status" id="stav-hodnoceni" role="status"></p>
        <hr />
        <p>Znáte někoho, kdo má životní pojištění a neví, co kryje?</p>
        <button type="button" class="share-link" id="sdilet">${ikona("share-2")}<span>Sdílet odkaz</span></button>
        <p class="fb-note lock">${ikona("lock", 12)}Sdílíte jen odkaz, ne svůj výsledek.</p>
      </div>
      <form class="fb-col interest" id="zajem" novalidate>
        <h3>Co dalšího byste chtěli zkontrolovat?</h3>
        <div class="chips">
          ${Object.entries(TEMATA)
            .map(
              ([klic, popis]) =>
                `<label class="chip"><input type="checkbox" name="tema" value="${klic}" /><span class="box">${ikona("check", 12)}</span><span>${esc(popis)}</span></label>`,
            )
            .join("")}
        </div>
        <div class="email-row">
          <input type="email" id="zajem-email" placeholder="E-mail, až to spustíme (nepovinné)" aria-label="E-mail (nepovinné)" autocomplete="email" />
          <button type="submit">Odeslat</button>
        </div>
        <p class="fb-note">E-mail použijeme jen pro tuto zprávu.</p>
        <p class="fb-status" id="stav-zajmu" role="status"></p>
      </form>
    </div>
  </section>`;
}

export function ohlasChovani() {
  const stav = (id: string, zprava: string, chyba = false) => {
    const el = $(id);
    el.classList.toggle("error", chyba);
    el.innerHTML = zprava ? `${chyba ? "" : ikona("check", 14)}${esc(zprava)}` : "";
  };

  // 1) Odpověď se odešle hned po kliknutí; změna odpovědi pošle opravu.
  let odeslano: boolean | null = null;
  const odpovedi = [...document.querySelectorAll<HTMLButtonElement>("[data-pomohlo]")];
  odpovedi.forEach((b) =>
    b.addEventListener("click", async () => {
      const pomohlo = b.dataset.pomohlo === "ano";
      if (pomohlo === odeslano) return;
      odpovedi.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      $("co-chybelo").hidden = pomohlo;
      const ok = await posli({ typ: "hodnoceni", pomohlo, ...(odeslano === null ? {} : { misto: odeslano }) });
      if (ok) odeslano = pomohlo;
      stav("stav-hodnoceni", ok ? "Díky za odpověď" : "Odpověď se nepodařilo odeslat.", !ok);
    }),
  );
  // Po „Ne“ jde jedním kliknutím říct, co chybělo. Každý důvod se pošle nejvýš jednou.
  document.querySelectorAll<HTMLButtonElement>("[data-chybelo]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (b.getAttribute("aria-pressed") === "true") return;
      b.setAttribute("aria-pressed", "true");
      if (!(await posli({ typ: "chybelo", duvod: b.dataset.chybelo }))) b.setAttribute("aria-pressed", "false");
    }),
  );

  // 2) Zájem o další kontroly, e-mail je nepovinný.
  const formular = $<HTMLFormElement>("zajem");
  formular.addEventListener("submit", async (e) => {
    e.preventDefault();
    const temata = [...formular.querySelectorAll<HTMLInputElement>("input[name=tema]:checked")].map((x) => x.value);
    const email = $<HTMLInputElement>("zajem-email").value.trim();
    if (email && !jeEmail(email)) return stav("stav-zajmu", "E-mail nevypadá správně.", true);
    if (!temata.length && !email) return stav("stav-zajmu", "Vyberte aspoň jednu možnost.", true);
    const tlacitko = formular.querySelector<HTMLButtonElement>("button[type=submit]")!;
    tlacitko.disabled = true;
    const ok = await posli({ typ: "zajem", temata, ...(email ? { email } : {}) });
    tlacitko.disabled = false;
    if (!ok) return stav("stav-zajmu", "Nepodařilo se odeslat. Zkuste to prosím znovu.", true);
    formular.querySelectorAll<HTMLInputElement>("input").forEach((x) => (x.disabled = true));
    tlacitko.disabled = true;
    stav("stav-zajmu", email ? "Díky, dáme vám vědět." : "Díky, zapsáno.");
  });

  // 3) Sdílí se jen adresa homepage: na telefonu přes nabídku systému, na počítači zkopírováním.
  const odkaz = `${location.origin}/`;
  const sdilet = $<HTMLButtonElement>("sdilet");
  const popisek = sdilet.lastElementChild!;
  sdilet.addEventListener("click", async () => {
    if (typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) {
      await navigator
        .share({ title: "Kontrola životního pojištění", text: "Zkontroluj si životní pojištění. Je to anonymní a bez registrace:", url: odkaz })
        .catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(odkaz);
      popisek.textContent = "Zkopírováno";
    } catch {
      popisek.textContent = odkaz;
    }
    setTimeout(() => (popisek.textContent = "Sdílet odkaz"), 2500);
  });
}
