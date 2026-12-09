import { $, esc, ikona, stahni } from "./dom";
import { type Hlaseni, hlaseniOSkryti, PROBLEMY, type Problem, podezrelaMista, pojistovnaZTextu, TYPY_PO_SKRYTI, TYPY_UDAJU, type TypUdaje } from "./uniky";

/** Co uživatel v textu hledá: vlastní slovo, nebo předpřipravený vzor. */
interface Hledani {
  vzor: RegExp | null;
  popis: string;
}

const RYCHLE: Record<string, { vzor?: RegExp; napoveda?: string; popis: string }> = {
  jmeno: { napoveda: "Napište své příjmení", popis: "jméno" },
  rc: { vzor: /\d{6}\s?\/\s?\d{3,4}/g, popis: "rodné číslo" },
  ulice: { napoveda: "Napište název své ulice", popis: "ulice" },
  email: { vzor: /[\w.+-]+@[\w-]+(\.[\w-]+)+/g, popis: "e-mail" },
};

/** Hlášení o chybě anonymizace. Posílá se jen typ a tvar údaje; kontrolu nesmí zdržet ani rozbít. */
const nahlas = (h: Hlaseni) => fetch("/api/unik", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(h) }).catch(() => {});

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ZNACKA = /\[[^\]\n]{1,80}\]/g;

function radekHtml(radek: string, vzor: RegExp | null): string {
  const zvyrazni = (kus: string) => {
    if (!vzor) return esc(kus);
    let out = "";
    let od = 0;
    for (const m of kus.matchAll(vzor)) {
      if (!m[0]) continue;
      out += `${esc(kus.slice(od, m.index))}<mark>${esc(m[0])}</mark>`;
      od = m.index + m[0].length;
    }
    return out + esc(kus.slice(od));
  };
  let out = "";
  let od = 0;
  for (const m of radek.matchAll(ZNACKA)) {
    out += zvyrazni(radek.slice(od, m.index));
    // Údaj, který skryl uživatel sám, má vlastní značku s ikonou.
    out += m[0] === "[SKRYTO]" ? `<span class="token user">${ikona("eye-off", 11)}SKRYTO</span>` : `<span class="token">${zvyrazni(m[0].slice(1, -1))}</span>`;
    od = m.index + m[0].length;
  }
  return out + zvyrazni(radek.slice(od));
}

/** Nápověda ke skrývání už byla zavřena nebo využita. Jen v paměti stránky, nic se neukládá. */
let napovedaZavrena = false;

/** Posluchače navěšené mimo krok (výběr textu); při dalším vykreslení se zruší. */
let uklid: AbortController | null = null;

/**
 * Krok 2: náhled anonymizovaného textu s hledáním a ručním skrytím údajů.
 * `text` je přesně to, co se po kliknutí odešle.
 */
export function krokNahled(
  kam: HTMLElement,
  vychozi: string,
  volby: { chyba: string | null; zmena: (text: string) => void; odeslat: () => void; ukazka?: boolean },
) {
  let text = vychozi;
  let hledani: Hledani = { vzor: null, popis: "" };
  /** Úseky textu, které pojistka před odesláním označila k ruční kontrole. */
  let podezrele: string[] = [];
  const pojistovna = pojistovnaZTextu(vychozi);
  uklid?.abort();
  uklid = new AbortController();

  kam.innerHTML = `
    <section class="step">
      <div class="header-copy">
        <h1>Tohle je vše, co uvidí AI.</h1>
        <p class="lead">Jména, adresy, kontakty, čísla účtů i číslo smlouvy jsme odstranili nebo nahradili zástupnými značkami. Z rodného čísla zůstal jen věk a pohlaví. Prohledejte text a ověřte, že v něm nic osobního nezůstalo. Cokoli dalšího můžete myší označit a skrýt.</p>
      </div>
      ${volby.chyba ? `<p class="alert" role="alert">${ikona("circle-alert", 18)}${esc(volby.chyba)}</p>` : ""}
      <div class="text-viewer">
        <div class="check-bar" id="kontrola" hidden>
          ${ikona("circle-alert", 18)}<span id="kontrola-text"></span>
          <button type="button" class="link-btn" id="kontrola-ukazat">Ukázat v textu</button>
        </div>
        <div class="toolbar">
          <label class="search-field">
            ${ikona("search")}
            <input type="search" id="hledat" placeholder="Hledat v textu, třeba své příjmení" aria-label="Hledat v textu" autocomplete="off" />
            <span class="search-count" id="pocet" aria-live="polite"></span>
          </label>
          <div class="quick-checks">
            <span>Rychlá kontrola:</span>
            <button type="button" data-rychle="jmeno">Vaše jméno</button>
            <button type="button" data-rychle="rc">Rodné číslo</button>
            <button type="button" data-rychle="ulice">Ulice</button>
            <button type="button" data-rychle="email">E-mail</button>
          </div>
          <span class="tb-divider" aria-hidden="true"></span>
          <div class="tb-actions">
            <button type="button" class="hide-btn idle" id="skryt">${ikona("eye-off", 15)}Skrýt označené</button>
            <span class="bubble" id="bublina" role="status" hidden></span>
            <button type="button" class="icon-btn" id="stahnout-text" title="Stáhnout text" aria-label="Stáhnout text">${ikona("download", 15)}</button>
          </div>
        </div>
        <div class="hide-tip" id="napoveda-skryti"${napovedaZavrena ? " hidden" : ""}>
          ${ikona("text-select", 16)}
          <p><b>Chcete skrýt ještě něco dalšího?</b> Označte ho myší (na mobilu podržte prst) a klikněte na „Skrýt označené“.</p>
          <button type="button" class="ht-dismiss" id="napoveda-rozumim">Rozumím</button>
        </div>
        <div class="hidden-strip" id="co-skryto" hidden>
          <span class="hs-done">${ikona("circle-check")}Skryto.</span>
          <span class="hs-ask">O jaký údaj šlo?</span>
          <div class="hs-chips">${TYPY_PO_SKRYTI.map(([k, popis]) => `<button type="button" data-typ="${k}">${popis}</button>`).join("")}</div>
          <span class="hs-hint">Odešleme jen typ údaje a jeho tvar (např. „Aaaa Aaaaaaaa“), ne samotný údaj.</span>
          <button type="button" class="hs-skip" data-typ="">Přeskočit</button>
        </div>
        <div class="document-wrap">
          <div class="document-body" id="dokument" tabindex="0" aria-label="Text, který se odešle"></div>
          <button type="button" class="selection-popover" id="skryt-vyber" hidden>${ikona("eye-off", 14)}Skrýt označené</button>
        </div>
        <div class="viewer-footer">
          <span class="footer-note">${ikona("lock")}<span>${volby.ukazka ? "Ukázka se smyšlenými údaji. Do AI se neposílá." : "Odejde jen tento text. Originál smlouvy zůstane u vás."}</span></span>
          <button type="button" class="btn primary" id="odeslat">${volby.ukazka ? "Pokračovat na přečtenou smlouvu" : "Odeslat AI ke čtení"}${ikona("arrow-right")}</button>
        </div>
      </div>
      <p class="report-row">${ikona("flag", 14)}<span>Odstranili jsme něco zbytečně, nebo je text nečitelný?</span>
        <button type="button" class="link-btn" id="nahlasit">Nahlásit jiný problém</button>
        <span class="report-state" id="hlaseni-stav" role="status"></span></p>
      <dialog class="dialog report-dialog" id="problem" aria-labelledby="problem-nadpis">
        <form method="dialog" id="problem-form">
          <div class="rd-head">
            <div><h2 id="problem-nadpis">Nahlásit jiný problém</h2>
              <p>Vyberte, čeho se problém týká. Pošleme vaši volbu a odhad pojišťovny, žádný text smlouvy.</p></div>
            <button type="button" class="rd-close" id="problem-zavrit" aria-label="Zavřít">${ikona("x", 18)}</button>
          </div>
          <div class="rd-options">${(Object.entries(PROBLEMY) as [Problem, readonly [string, string]][])
            .map(
              ([k, [nadpis, popis]]) => `<label class="rd-option">
                <input type="radio" name="problem" value="${k}" />
                <span class="rd-radio" aria-hidden="true"></span>
                <span class="rd-copy"><b>${nadpis}</b>${popis ? `<span>${popis}</span>` : ""}</span>
              </label>`,
            )
            .join("")}</div>
          <div class="dialog-actions">
            <button type="button" class="btn secondary" id="problem-zrusit">Zrušit</button>
            <button type="submit" class="btn primary" id="problem-odeslat" disabled>Odeslat hlášení</button>
          </div>
        </form>
      </dialog>
    </section>`;

  const vstup = $<HTMLInputElement>("hledat");
  const dokument = $("dokument");
  const tlacitko = $<HTMLButtonElement>("skryt");
  const popover = $<HTMLButtonElement>("skryt-vyber");

  /** Krátká neutrální bublina u tlačítka; sama zmizí. */
  let casovac = 0;
  const bublina = (zprava: string) => {
    const el = $("bublina");
    el.textContent = zprava;
    el.hidden = false;
    clearTimeout(casovac);
    casovac = window.setTimeout(() => (el.hidden = true), 2600);
  };

  const prekresli = () => {
    const radky = text.split("\n");
    dokument.innerHTML = `<div class="doc-lines">${radky
      .map((r, i) => `<span class="no">${i + 1}</span><span class="ln">${radekHtml(r, hledani.vzor)}</span>`)
      .join("")}</div>`;
    // Pojistka před odesláním: co v textu ještě vypadá jako osobní údaj.
    const mista = podezrelaMista(text);
    $("kontrola").hidden = mista.length === 0;
    if (mista.length) {
      const typy = [...new Set(mista.map((m) => TYPY_UDAJU[m.typ].toLowerCase()))].join(", ");
      const n = mista.length;
      $("kontrola-text").textContent =
        `${n} ${n === 1 ? "místo stojí" : n < 5 ? "místa stojí" : "míst stojí"} za kontrolu. Vypadá to jako: ${typy}. Pokud je to váš údaj, označte ho a skryjte.`;
      podezrele = [...new Set(mista.map((m) => radky[m.radek].slice(m.od, m.od + m.delka)))];
    }
    const pocet = $("pocet");
    if (!hledani.vzor) {
      pocet.textContent = "";
    } else {
      const n = [...text.matchAll(hledani.vzor)].filter((m) => m[0]).length;
      const tvar = n === 1 ? "výskyt" : n >= 2 && n <= 4 ? "výskyty" : "výskytů";
      pocet.textContent = `${n} ${tvar}`;
      pocet.classList.toggle("found", n > 0);
      dokument.querySelector("mark")?.scrollIntoView({ block: "nearest" });
    }
    vyberZmenen();
  };

  /** Označený text, pokud leží celý v náhledu a na jednom řádku. */
  const vyber = (): { text: string; range: Range } | null => {
    const s = window.getSelection();
    if (!s || s.isCollapsed || !s.rangeCount || !dokument.contains(s.anchorNode) || !dokument.contains(s.focusNode)) return null;
    const oznaceno = s.toString().trim();
    return oznaceno ? { text: oznaceno, range: s.getRangeAt(0) } : null;
  };
  const lzeSkryt = (oznaceno: string) => !oznaceno.includes("\n") && !/[[\]]/.test(oznaceno) && text.includes(oznaceno);

  const zavriNapovedu = () => {
    napovedaZavrena = true;
    $("napoveda-skryti").hidden = true;
  };
  $("napoveda-rozumim").addEventListener("click", zavriNapovedu);

  /** Text označený ve chvíli, kdy prst nebo myš stiskly plovoucí tlačítko; dotyk výběr často zruší dřív, než přijde kliknutí. */
  let drzeny: string | null = null;
  const dotykem = window.matchMedia("(pointer: coarse)").matches;

  /** Tlačítko v liště a plovoucí bublina se řídí tím, jestli je něco označeno. */
  function vyberZmenen() {
    if (drzeny) return;
    const v = vyber();
    tlacitko.classList.toggle("idle", !v);
    if (!v || !lzeSkryt(v.text)) {
      popover.hidden = true;
      return;
    }
    const obal = dokument.parentElement!.getBoundingClientRect();
    const r = v.range.getBoundingClientRect();
    popover.hidden = false;
    const sirka = popover.offsetWidth;
    const vlevo = Math.min(Math.max(8, r.left - obal.left + r.width / 2 - sirka / 2), obal.width - sirka - 8);
    // Nad výběrem; když by bublina vyjela z rámečku, dá se pod něj. Při výběru prstem je nad výběrem nabídka systému, proto vždy pod něj.
    const nahore = r.top - obal.top - popover.offsetHeight - 8;
    popover.style.left = `${vlevo}px`;
    popover.style.top = `${nahore < 4 || dotykem ? r.bottom - obal.top + (dotykem ? 28 : 8) : nahore}px`;
  }
  document.addEventListener("selectionchange", vyberZmenen, { signal: uklid.signal });
  dokument.addEventListener("scroll", () => (popover.hidden = true));

  const skryj = () => {
    const oznaceno = vyber()?.text ?? drzeny;
    drzeny = null;
    if (!oznaceno) return bublina("Nejdřív označte text");
    if (!lzeSkryt(oznaceno)) return bublina("Označte jen souvislý kus textu na jednom řádku");
    // Hlášení se připraví z textu před skrytím, odejde až po výběru typu údaje.
    const pripravene = hlaseniOSkryti(text, oznaceno, "jine");
    text = text.split(oznaceno).join("[SKRYTO]");
    volby.zmena(text);
    window.getSelection()?.removeAllRanges();
    $("bublina").hidden = true;
    zavriNapovedu();
    prekresli();
    const pruh = $("co-skryto");
    pruh.hidden = false;
    pruh.querySelectorAll<HTMLButtonElement>("[data-typ]").forEach(
      (b) =>
        (b.onclick = () => {
          pruh.hidden = true;
          if (b.dataset.typ) nahlas({ ...pripravene, typ: b.dataset.typ as TypUdaje });
        }),
    );
  };
  tlacitko.addEventListener("click", skryj);
  // Kliknutí na bublinu nesmí zrušit výběr dřív, než se zpracuje.
  popover.addEventListener("mousedown", (e) => e.preventDefault());
  popover.addEventListener("pointerdown", () => {
    const v = vyber();
    drzeny = v && lzeSkryt(v.text) ? v.text : null;
    // Když kliknutí nepřijde (prst sjel jinam), výběr se přestane držet.
    window.setTimeout(() => {
      if (!drzeny) return;
      drzeny = null;
      vyberZmenen();
    }, 1500);
  });
  popover.addEventListener("click", skryj);
  tlacitko.addEventListener("mousedown", (e) => e.preventDefault());

  vstup.addEventListener("input", () => {
    const q = vstup.value.trim();
    hledani = q.length >= 2 ? { vzor: new RegExp(escapeRegExp(q), "giu"), popis: "hledané slovo" } : { vzor: null, popis: "" };
    prekresli();
  });
  kam.querySelectorAll<HTMLButtonElement>("[data-rychle]").forEach((b) =>
    b.addEventListener("click", () => {
      const r = RYCHLE[b.dataset.rychle!];
      vstup.value = "";
      if (r.vzor) {
        vstup.placeholder = "Hledat v textu, třeba své příjmení";
        hledani = { vzor: r.vzor, popis: r.popis };
      } else {
        vstup.placeholder = r.napoveda!;
        hledani = { vzor: null, popis: "" };
        vstup.focus();
      }
      prekresli();
    }),
  );
  $("kontrola-ukazat").addEventListener("click", () => {
    if (!podezrele.length) return;
    vstup.value = "";
    hledani = { vzor: new RegExp(podezrele.map(escapeRegExp).join("|"), "gu"), popis: "možný osobní údaj" };
    prekresli();
  });

  // Nahlásit jiný problém: dialog s volbami, bez volného textu.
  const dialog = $<HTMLDialogElement>("problem");
  const odeslatHlaseni = $<HTMLButtonElement>("problem-odeslat");
  const zvoleny = () => dialog.querySelector<HTMLInputElement>("input[name=problem]:checked")?.value as Problem | undefined;
  $("nahlasit").addEventListener("click", () => {
    dialog.querySelectorAll<HTMLInputElement>("input[name=problem]").forEach((r) => (r.checked = false));
    odeslatHlaseni.disabled = true;
    dialog.showModal();
  });
  dialog.addEventListener("change", () => (odeslatHlaseni.disabled = !zvoleny()));
  for (const id of ["problem-zavrit", "problem-zrusit"]) $(id).addEventListener("click", () => dialog.close());
  $("problem-form").addEventListener("submit", () => {
    const problem = zvoleny();
    if (!problem) return;
    nahlas({ zdroj: "hlaseni", problem, pojistovna });
    $("hlaseni-stav").textContent = "Díky, hlášení jsme dostali.";
  });

  $("stahnout-text").addEventListener("click", () => stahni("smlouva-anonymizovana.txt", text));
  $("odeslat").addEventListener("click", volby.odeslat);
  prekresli();
}
