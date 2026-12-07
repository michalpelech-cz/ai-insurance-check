import { $, esc, ikona, stahni } from "./dom";
import { hlaseniOSkryti, pojistovnaZTextu, podezrelaMista, TYPY_UDAJU, type Hlaseni, type TypUdaje } from "./uniky";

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
const nahlas = (h: Hlaseni) =>
  fetch("/api/unik", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(h) }).catch(() => {});

const typyHtml = (vynechat: TypUdaje[] = []) =>
  (Object.entries(TYPY_UDAJU) as [TypUdaje, string][])
    .filter(([k]) => !vynechat.includes(k))
    .map(([k, popis]) => `<button type="button" class="chip" data-typ="${k}">${popis}</button>`)
    .join("");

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
    out += `${zvyrazni(radek.slice(od, m.index))}<span class="token">${zvyrazni(m[0].slice(1, -1))}</span>`;
    od = m.index + m[0].length;
  }
  return out + zvyrazni(radek.slice(od));
}

/**
 * Krok 2: náhled anonymizovaného textu s hledáním a ručním skrytím údajů.
 * `text` je přesně to, co se po kliknutí odešle.
 */
export function krokNahled(
  kam: HTMLElement,
  vychozi: string,
  volby: { chyba: string | null; zmena: (text: string) => void; odeslat: () => void },
) {
  let text = vychozi;
  let hledani: Hledani = { vzor: null, popis: "" };
  /** Úseky textu, které pojistka před odesláním označila k ruční kontrole. */
  let podezrele: string[] = [];
  const pojistovna = pojistovnaZTextu(vychozi);

  kam.innerHTML = `
    <section class="step">
      <div class="header-copy">
        <h1>Tohle je vše, co uvidí AI.</h1>
        <p class="lead">Jména, adresy, kontakty, čísla účtů i číslo smlouvy jsme odstranili nebo nahradili zástupnými značkami. Z rodného čísla zůstal jen věk a pohlaví. Prohledejte text a ověřte, že v něm nic osobního nezůstalo.</p>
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
          <span class="search-result" id="vysledek-hledani" hidden></span>
          <div class="quick-checks">
            <span>Rychlá kontrola:</span>
            <button type="button" data-rychle="jmeno">Vaše jméno</button>
            <button type="button" data-rychle="rc">Rodné číslo</button>
            <button type="button" data-rychle="ulice">Ulice</button>
            <button type="button" data-rychle="email">E-mail</button>
          </div>
        </div>
        <div class="document-body" id="dokument" tabindex="0" aria-label="Text, který se odešle"></div>
        <div class="report-panel" id="co-skryto" hidden>
          <div class="rp-text"><b>Co jste skryli?</b><span>Pomůže nám to anonymizaci opravit pro další smlouvy. Odešle se jen typ údaje a jeho tvar, například „Aaaa Aaaaaaaa“. Samotný údaj neodchází.</span></div>
          <div class="rp-chips">${typyHtml()}<button type="button" class="link-btn" data-typ="">Neposílat</button></div>
        </div>
        <form class="report-panel" id="hlaseni" hidden>
          <div class="rp-text"><b>Nahlásit problém s anonymizací</b><span>Zůstalo v textu něco osobního, nebo vám tu něco nesedí? Vyberte, čeho se to týká. Údaj sám do poznámky nepište; raději ho v textu označte a skryjte.</span></div>
          <div class="rp-chips" id="hlaseni-typy">${typyHtml()}</div>
          <div class="rp-row">
            <input type="text" id="hlaseni-poznamka" maxlength="200" placeholder="Nepovinná poznámka, třeba kde v textu to je" aria-label="Poznámka k hlášení" autocomplete="off" />
            <button type="submit" class="btn secondary">Odeslat hlášení</button>
          </div>
          <span class="rp-state" id="hlaseni-stav" role="status"></span>
        </form>
        <div class="viewer-footer">
          <span class="footer-note" id="poznamka">${ikona("shield")}<span>Do AI odejde pouze tento text. Originál smlouvy nikdy neopustí váš počítač.</span></span>
          <div class="viewer-actions">
            ${import.meta.env.DEV ? `<button type="button" class="dev-link" id="stahnout-text">Stáhnout text</button>` : ""}
            <button type="button" class="link-btn" id="nahlasit">Nahlásit problém</button>
            <button type="button" class="btn secondary" id="skryt">Skrýt další údaj</button>
            <button type="button" class="btn primary" id="odeslat">Odeslat k vyhodnocení${ikona("arrow-right")}</button>
          </div>
        </div>
      </div>
    </section>`;

  const vstup = $<HTMLInputElement>("hledat");
  const poznamka = (zprava: string, varovani = false) => {
    const el = $("poznamka");
    el.classList.toggle("warn", varovani);
    el.lastElementChild!.textContent = zprava;
  };

  const prekresli = () => {
    const radky = text.split("\n");
    $("dokument").innerHTML = `<div class="doc-lines">${radky
      .map((r, i) => `<span class="no">${i + 1}</span><span class="ln">${radekHtml(r, hledani.vzor)}</span>`)
      .join("")}</div>`;
    // Pojistka před odesláním: co v textu ještě vypadá jako osobní údaj.
    const mista = podezrelaMista(text);
    $("kontrola").hidden = mista.length === 0;
    if (mista.length) {
      const typy = [...new Set(mista.map((m) => TYPY_UDAJU[m.typ].toLowerCase()))].join(", ");
      const n = mista.length;
      $("kontrola-text").textContent = `${n} ${n === 1 ? "místo stojí" : n < 5 ? "místa stojí" : "míst stojí"} za kontrolu. Vypadá to jako: ${typy}. Pokud je to váš údaj, označte ho a skryjte.`;
      podezrele = [...new Set(mista.map((m) => radky[m.radek].slice(m.od, m.od + m.delka)))];
    }
    const vysledek = $("vysledek-hledani");
    const pocet = $("pocet");
    if (!hledani.vzor) {
      vysledek.hidden = true;
      pocet.textContent = "";
      return;
    }
    const n = [...text.matchAll(hledani.vzor)].filter((m) => m[0]).length;
    const tvar = n === 1 ? "výskyt" : n >= 2 && n <= 4 ? "výskyty" : "výskytů";
    pocet.textContent = `${n} ${tvar}`;
    pocet.classList.toggle("found", n > 0);
    vysledek.hidden = false;
    vysledek.classList.toggle("found", n > 0);
    vysledek.innerHTML =
      n > 0
        ? hledani.popis === "možný osobní údaj"
          ? `${ikona("circle-alert")}Zvýrazněná místa zkontrolujte. Co je vaše, označte myší a skryjte.`
          : `${ikona("circle-alert")}V textu zůstal údaj (${esc(hledani.popis)}). Označte ho myší a skryjte.`
        : `${ikona("circle-check")}Text neobsahuje ${hledani.popis === "hledané slovo" ? "hledané slovo" : esc(hledani.popis)}`;
    $("dokument").querySelector("mark")?.scrollIntoView({ block: "nearest" });
  };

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

  $("skryt").addEventListener("click", () => {
    const vyber = window.getSelection();
    const oznaceno = vyber && $("dokument").contains(vyber.anchorNode) ? vyber.toString().trim() : "";
    if (!oznaceno) {
      poznamka("Nejdřív v textu označte myší údaj, který chcete skrýt.", true);
      return;
    }
    if (oznaceno.includes("\n") || !text.includes(oznaceno)) {
      poznamka("Označte jen souvislý kus textu na jednom řádku.", true);
      return;
    }
    const n = text.split(oznaceno).length - 1;
    // Hlášení se připraví z textu před skrytím, odejde až po výběru typu údaje.
    const pripravene = hlaseniOSkryti(text, oznaceno, "jine");
    const panel = $("co-skryto");
    panel.hidden = false;
    $("hlaseni").hidden = true;
    panel.querySelectorAll<HTMLButtonElement>("[data-typ]").forEach(
      (b) =>
        (b.onclick = () => {
          panel.hidden = true;
          if (!b.dataset.typ) return;
          nahlas({ ...pripravene, typ: b.dataset.typ as TypUdaje });
          poznamka("Díky. Podle tvaru údaje anonymizaci opravíme.");
        }),
    );
    text = text.split(oznaceno).join("[SKRYTO]");
    volby.zmena(text);
    vyber?.removeAllRanges();
    prekresli();
    poznamka(`Skryto na ${n} ${n === 1 ? "místě" : "místech"}. Do AI odejde pouze tento text.`);
  });
  $("kontrola-ukazat").addEventListener("click", () => {
    if (!podezrele.length) return;
    vstup.value = "";
    hledani = { vzor: new RegExp(podezrele.map(escapeRegExp).join("|"), "gu"), popis: "možný osobní údaj" };
    prekresli();
  });

  // Nahlásit problém: typ údaje a nepovinná poznámka.
  let typHlaseni: TypUdaje | null = null;
  $("nahlasit").addEventListener("click", () => {
    const f = $("hlaseni");
    f.hidden = !f.hidden;
    $("co-skryto").hidden = true;
    if (!f.hidden) f.scrollIntoView({ block: "nearest" });
  });
  $("hlaseni-typy").querySelectorAll<HTMLButtonElement>("[data-typ]").forEach((b) =>
    b.addEventListener("click", () => {
      typHlaseni = b.dataset.typ as TypUdaje;
      $("hlaseni-typy").querySelectorAll(".chip").forEach((x) => x.classList.toggle("on", x === b));
      stavHlaseni("");
    }),
  );
  const stavHlaseni = (zprava: string) => ($("hlaseni-stav").textContent = zprava);
  $("hlaseni").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!typHlaseni) return stavHlaseni("Vyberte, čeho se problém týká.");
    const pole = $<HTMLInputElement>("hlaseni-poznamka");
    nahlas({ zdroj: "hlaseni", typ: typHlaseni, tvar: null, popisek: null, radek: null, vyskytu: null, pojistovna, poznamka: pole.value.trim() || null });
    pole.value = "";
    typHlaseni = null;
    $("hlaseni-typy").querySelectorAll(".chip").forEach((x) => x.classList.remove("on"));
    stavHlaseni("Díky, hlášení jsme dostali. Podíváme se na to co nejdřív.");
  });
  document.getElementById("stahnout-text")?.addEventListener("click", () => stahni("smlouva.txt", text));
  $("odeslat").addEventListener("click", volby.odeslat);
  prekresli();
}
