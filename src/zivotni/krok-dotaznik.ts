import { $, cislo, ikona, t, tisice } from "../jadro/dom";
import { type AdultProfile, evaluate, type Profile, type StatusPrijmu } from "./evaluate";
import { kdoJe } from "./kroky-spolecne";
import type { Contract } from "./schema";
import { zaznamStatistiky } from "./statistika";

const STATUSY: [StatusPrijmu, string][] = [
  ["zamestnanec", "Zaměstnanec"],
  ["osvc", "OSVČ"],
  ["rodicovska", "Mateřská / rodičovská"],
  ["bez_prijmu", "Bez příjmu"],
];

export function krokDotaznik(
  kam: HTMLElement,
  c: Contract,
  predvyplneno: Profile | null,
  prispet: boolean,
  vyhodnotit: (profil: Profile, prispet: boolean) => void,
) {
  const dospeli = c.osoby.filter((o) => o.role === "dospely");
  const vekyDeti = c.osoby.filter((o) => o.role === "dite" && o.vek !== null).map((o) => o.vek!);
  const nejmladsi = vekyDeti.length ? Math.min(...vekyDeti) : null;

  /** Povinná pole nesou hvězdičku, nepovinná poznámku za popiskem. */
  const znacka = (povinne: boolean) => (povinne ? `<span class="req" aria-hidden="true">*</span>` : `<span class="opt">(nepovinné)</span>`);
  const pole = (id: string, popis: string, hodnota: number | null | undefined, jednotka: string, povinne: boolean, napoveda = "") => `
    <div class="field" data-pole="${id}">
      <label for="${id}">${t(popis)}${znacka(povinne)}</label>
      <div class="input"><input type="text" inputmode="numeric" id="${id}" value="${tisice(hodnota)}" placeholder="—" autocomplete="off" ${povinne ? 'aria-required="true"' : ""} /><span class="unit">${jednotka}</span></div>
      ${napoveda ? `<span class="hint">${t(napoveda)}</span>` : ""}
    </div>`;
  const vyber = (id: string, popis: string, moznosti: [string, string][], vybrano: string) => `
    <div class="field" data-pole="${id}">
      <label for="${id}">${t(popis)}${znacka(true)}</label>
      <div class="input"><select id="${id}">${moznosti
        .map(([v, text]) => `<option value="${v}" ${v === vybrano ? "selected" : ""}>${text}</option>`)
        .join("")}</select>${ikona("chevron-down")}</div>
    </div>`;

  kam.innerHTML = `
    <section class="step on-surface">
      <div class="header-copy">
        <h1>Kolik byste skutečně potřebovali?</h1>
        <p class="lead">Několik otázek o příjmu a domácnosti. Odpovědi se do AI neposílají.</p>
      </div>
      <details class="why">
        <summary>${ikona("circle-question-mark", 18)}<b>Proč to potřebujeme vědět</b><span class="teaser">· bez toho nejde smlouvu posoudit</span>
          <span class="lbl closed">Zobrazit</span><span class="lbl opened">Skrýt</span>${ikona("chevron-down", 18, "closed")}${ikona("chevron-up", 18, "opened")}</summary>
        <div class="why-body">
          <p>${t("Kvalitu smlouvy nejde posoudit bez znalosti vaší situace. Stejné pojištění může jedné domácnosti stačit a druhou nechat bez peněz. Vaše odpovědi nám řeknou, kolik byste při vážné události skutečně potřebovali.")}</p>
          <div class="why-example">
            <span class="lbl">Příklad</span>
            <span class="intro">${t("Pojištění smrti na 1 000 000 Kč:")}</span>
            <div><span>Nikdo na vás nezávisí</span><b class="yes">nemusí být potřeba</b></div>
            <div><span>Partner, dvě děti a hypotéka</span><b class="no">nemusí stačit</b></div>
          </div>
        </div>
      </details>
      <p class="req-legend"><span class="req" aria-hidden="true">*</span>${t("Povinné údaje. Pokud něco nemáte (úvěry, dluhy, úspory), napište 0.")}</p>
      ${dospeli
        .map((o, i) => {
          const p = predvyplneno?.dospeli[i];
          return `<div class="group">
            <div class="group-label">
              <h2>${t(o.oznaceni)}</h2>
              <span class="who">${t(kdoJe(o))}</span>
              <p class="why-text">${t(
                i === 0
                  ? "Z příjmu spočítáme, o kolik peněz byste přišli při nemoci nebo invaliditě a kolik by z toho pokryly státní dávky."
                  : "Každý dospělý má jiný příjem i jiný nárok na dávky od státu, proto se ptáme zvlášť.",
              )}</p>
            </div>
            <div class="fields">
              ${vyber(`status-${i}`, "Zdroj příjmu", STATUSY, p?.status ?? "zamestnanec")}
              ${pole(`prijem-${i}`, "Čistý měsíční příjem", p?.prijem, "Kč", true, "Na rodičovské uveďte očekávaný příjem po návratu.")}
              ${pole(`vek-${i}`, "Věk", o.vek, "let", true)}
              ${pole(`vz-${i}`, "OSVČ: vyměřovací základ", p?.vymerovaciZaklad, "Kč", false, "Nevíte? Nechte prázdné, použijeme odhad.")}
              ${vyber(
                `nem-${i}`,
                "OSVČ: nemocenské pojištění",
                [
                  ["ne", "Ne"],
                  ["ano", "Ano"],
                ],
                p?.nemocenske ? "ano" : "ne",
              )}
            </div>
          </div>`;
        })
        .join("")}
      <div class="group">
        <div class="group-label">
          <h2>Domácnost</h2>
          <p class="why-text">${t("Výdaje a dluhy ukazují, kolik domácnost potřebuje, aby vyšla. Věk dětí určuje, jak dlouho by vás rodina potřebovala. Úspory zohledníme u pracovní neschopnosti.")}</p>
        </div>
        <div class="fields">
          ${pole("vydaje", "Měsíční výdaje vč. splátek", predvyplneno?.vydaje, "Kč", true)}
          ${pole("splatky", "Z toho splátky úvěrů", predvyplneno?.splatky, "Kč", true)}
          ${pole("dluhy", "Zbývající dluhy celkem", predvyplneno?.dluhy, "Kč", true)}
          ${pole("rezervy", "Úspory a investice", predvyplneno?.rezervy, "Kč", true)}
          ${pole("dite", "Věk nejmladšího dítěte", predvyplneno ? predvyplneno.vekNejmladsihoDitete : nejmladsi, "let", false, "Bez dětí nechte prázdné.")}
        </div>
      </div>
      <div class="stat-box">
        <label class="switch">
          <input type="checkbox" id="prispet" ${prispet ? "checked" : ""} />
          <span class="track" aria-hidden="true"></span>
          <span class="switch-text">
            <b>Přispět anonymně do statistik</b>
            <span>${t("Uložíme jen hrubý souhrn: pojišťovnu, produkt, zaokrouhlené částky a pásma věku, příjmu, výdajů, dluhů a úspor. Žádné jméno ani přesné údaje. Můžete to vypnout.")}</span>
          </span>
        </label>
        <details class="stat-preview" id="stat-detail">
          <summary>${ikona("chevron-down", 16)}Zobrazit, co přesně se odešle</summary>
          <pre id="stat-nahled"></pre>
        </details>
      </div>
      <div class="form-footer">
        <span class="form-error" id="chyba-dotaznik" role="alert"></span>
        <button type="button" class="btn primary large" id="vyhodnotit">Vyhodnotit smlouvu${ikona("arrow-right")}</button>
      </div>
    </section>`;

  // Pole pro OSVČ se zobrazí jen u OSVČ.
  dospeli.forEach((_, i) => {
    const prepni = () => {
      const osvc = $<HTMLSelectElement>(`status-${i}`).value === "osvc";
      for (const id of [`vz-${i}`, `nem-${i}`]) {
        kam.querySelector<HTMLElement>(`[data-pole="${id}"]`)!.hidden = !osvc;
      }
    };
    $(`status-${i}`).addEventListener("change", prepni);
    prepni();
  });
  kam.querySelectorAll<HTMLInputElement>(".fields input").forEach((inp) =>
    inp.addEventListener("blur", () => {
      const v = cislo(inp.value);
      if (v !== null && !Number.isNaN(v)) inp.value = tisice(v);
    }),
  );

  /** Přečte formulář. S `oznacit` zvýrazní chybná pole (při odeslání), jinak jen potichu čte (pro náhled). */
  const prectiProfil = (oznacit: boolean) => {
    const spatne: string[] = [];
    /** `kladne`: musí být vyplněno a větší než nula; `vyplnene`: musí být vyplněno, nula je v pořádku. */
    const hodnota = (id: string, povinne: "kladne" | "vyplnene" | "" = "") => {
      const v = cislo($<HTMLInputElement>(id).value);
      const chyba = Number.isNaN(v) || (povinne === "kladne" && !v) || (povinne === "vyplnene" && v === null);
      if (oznacit) kam.querySelector(`[data-pole="${id}"]`)!.classList.toggle("invalid", chyba);
      if (chyba) spatne.push(id);
      return Number.isNaN(v) ? null : v;
    };
    const veky: (number | null)[] = [];
    const profil: Profile = {
      dospeli: dospeli.map((_, i): AdultProfile => {
        const status = $<HTMLSelectElement>(`status-${i}`).value as StatusPrijmu;
        veky.push(hodnota(`vek-${i}`, "kladne"));
        return {
          status,
          prijem: hodnota(`prijem-${i}`, status === "bez_prijmu" ? "" : "kladne") ?? 0,
          vymerovaciZaklad: status === "osvc" ? hodnota(`vz-${i}`) : null,
          nemocenske: status === "osvc" && $<HTMLSelectElement>(`nem-${i}`).value === "ano",
        };
      }),
      vydaje: hodnota("vydaje", "kladne") ?? 0,
      splatky: hodnota("splatky", "vyplnene") ?? 0,
      dluhy: hodnota("dluhy", "vyplnene") ?? 0,
      rezervy: hodnota("rezervy", "vyplnene") ?? 0,
      vekNejmladsihoDitete: hodnota("dite"),
    };
    return { profil, veky, spatne };
  };

  // Náhled přesného záznamu pro statistiky.
  const prepinac = $<HTMLInputElement>("prispet");
  const detail = $<HTMLDetailsElement>("stat-detail");
  const nahled = () => {
    if (!detail.open) return;
    const { profil, veky, spatne } = prectiProfil(false);
    let text: string;
    if (!prepinac.checked) text = "Vypnuto. Do statistik se neodešle nic.";
    else if (spatne.length) text = "Náhled se zobrazí, jakmile vyplníte povinná pole.";
    else {
      const kopie = structuredClone(c);
      kopie.osoby.filter((o) => o.role === "dospely").forEach((o, i) => (o.vek = veky[i] ?? o.vek));
      text = JSON.stringify(zaznamStatistiky(kopie, profil, evaluate(kopie, profil)), null, 2);
    }
    $("stat-nahled").textContent = text;
  };
  detail.addEventListener("toggle", nahled);
  prepinac.addEventListener("change", nahled);
  kam.querySelectorAll(".fields input, .fields select").forEach((el) => el.addEventListener("change", nahled));

  $("vyhodnotit").addEventListener("click", () => {
    const { profil, veky, spatne } = prectiProfil(true);
    if (spatne.length) {
      $("chyba-dotaznik").textContent = "Doplňte nebo opravte zvýrazněná pole. Do polí patří jen čísla; kde nic nemáte, napište 0.";
      $(spatne[0]).focus();
      return;
    }
    dospeli.forEach((o, i) => {
      if (veky[i]) o.vek = veky[i];
    });
    vyhodnotit(profil, prepinac.checked);
  });
}

// ---------- Krok 5: výsledek ----------
