import { $, esc, ikona } from "./dom";
import { jeEmail, TEMATA } from "./ohlas-data";

const posli = (telo: object) =>
  fetch("/api/ohlas", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(telo) }).then(
    (r) => r.ok,
    () => false,
  );

/** Panel pod výsledkem: hodnocení, zájem o další kontroly a sdílení odkazu. S kontrolou se nijak nespojuje. */
export function ohlasHtml(): string {
  const cislo = (n: number, nadpis: string) => `<h3><span class="col-num">${n}</span>${nadpis}</h3>`;
  return `<section class="feedback no-print" aria-labelledby="ohlas-nadpis">
    <div class="fb-head">
      <h2 id="ohlas-nadpis">Pomohla vám kontrola?</h2>
      <p>Pár kliknutí nám řekne, jestli máme službu rozšířit. Odpovědi nespojujeme s vaší smlouvou.</p>
    </div>
    <div class="fb-cols">
      <div class="fb-col rating">
        ${cislo(1, "Jak hodnotíte kontrolu?")}
        <div class="rating-scale" role="group" aria-label="Hodnocení od 1 do 5">
          ${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-znamka="${n}" aria-pressed="false">${n}</button>`).join("")}
        </div>
        <div class="scale-ends"><span>Špatně</span><span>Výborně</span></div>
        <p class="fb-status" id="stav-hodnoceni" role="status"></p>
      </div>
      <form class="fb-col interest" id="zajem" novalidate>
        ${cislo(2, "Co dalšího vám máme pomoct zkontrolovat?")}
        <p>Fungovalo by to stejně jako tato kontrola: bez účtu, anonymně.</p>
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
        <p class="fb-note">Odesláním souhlasíte s použitím e-mailu jen pro tuto zprávu. E-mail uložíme odděleně od kontroly nejdéle na dva roky.</p>
        <p class="fb-status" id="stav-zajmu" role="status"></p>
      </form>
      <div class="fb-col share">
        ${cislo(3, "Pošlete to dál")}
        <p>Znáte někoho, kdo má životní pojištění a neví, co kryje?</p>
        <button type="button" class="copy-link" id="kopirovat">${ikona("link")}<span>Zkopírovat odkaz</span></button>
        <div class="share-buttons">
          <a id="sdilet-email">${ikona("mail", 14)}E-mail</a>
          <a id="sdilet-zprava">${ikona("message-circle", 14)}Zpráva</a>
          <button type="button" id="sdilet">${ikona("share-2", 14)}Sdílet</button>
        </div>
        <p class="fb-note lock">${ikona("lock", 12)}Sdílíte jen odkaz, ne svůj výsledek.</p>
      </div>
    </div>
  </section>`;
}

export function ohlasChovani() {
  const stav = (id: string, zprava: string, chyba = false) => {
    const el = $(id);
    el.classList.toggle("error", chyba);
    el.innerHTML = zprava ? `${chyba ? "" : ikona("check", 14)}${esc(zprava)}` : "";
  };

  // 1) Hodnocení se odešle hned po kliknutí; změna známky pošle opravu.
  let odeslana: number | null = null;
  const znamky = [...document.querySelectorAll<HTMLButtonElement>("[data-znamka]")];
  znamky.forEach((b) =>
    b.addEventListener("click", async () => {
      const hodnota = Number(b.dataset.znamka);
      if (hodnota === odeslana) return;
      znamky.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const ok = await posli({ typ: "hodnoceni", hodnota, ...(odeslana ? { misto: odeslana } : {}) });
      if (ok) odeslana = hodnota;
      stav("stav-hodnoceni", ok ? "Díky za hodnocení" : "Hodnocení se nepodařilo odeslat.", !ok);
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

  // 3) Sdílí se jen adresa homepage.
  const odkaz = `${location.origin}/`;
  const text = "Zkontroluj si životní pojištění. Je to anonymní a bez registrace:";
  $<HTMLAnchorElement>("sdilet-email").href =
    `mailto:?subject=${encodeURIComponent("Kontrola životního pojištění")}&body=${encodeURIComponent(`${text} ${odkaz}`)}`;
  $<HTMLAnchorElement>("sdilet-zprava").href = `sms:?&body=${encodeURIComponent(`${text} ${odkaz}`)}`;
  const sdilet = $<HTMLButtonElement>("sdilet");
  if (navigator.share) {
    sdilet.addEventListener("click", () => void navigator.share({ title: "Kontrola životního pojištění", text, url: odkaz }).catch(() => {}));
  } else sdilet.hidden = true;
  $("kopirovat").addEventListener("click", async () => {
    const popisek = $("kopirovat").lastElementChild!;
    try {
      await navigator.clipboard.writeText(odkaz);
      popisek.textContent = "Odkaz zkopírován";
    } catch {
      popisek.textContent = odkaz;
    }
    setTimeout(() => (popisek.textContent = "Zkopírovat odkaz"), 2500);
  });
}
