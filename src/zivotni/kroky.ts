import { zaznamenej } from "../jadro/mereni";
import { ohlasChovani, ohlasHtml } from "../jadro/ohlas";
import { $, cislo, esc, ikona, kc, stahni, t, tisice } from "../jadro/dom";
import { evaluate, type AdultProfile, type Finding, type Profile, type Report, type StatusPrijmu } from "./evaluate";
import { MAX_ZNAKU_PODMINEK, naZaznam, PodminkySchema, typySmlouvy, vypadaJakoSmlouva } from "./podminky";
import { prehledOsoby, spolecnaDoba, type Polozka, type Skupina } from "./prehled";
import { najdiProdukt, podminkyProSmlouvu, type ProductRecord } from "./produkty";
import { aktualniCastka, type Contract, type Coverage, type Person } from "./schema";
import { TYPY_UDAJU, type TypUdaje } from "../jadro/uniky";
import type { DataReportu } from "./report-pdf";
import { stahniReport } from "./report-stazeni";
import { popisNalezu, POPISKY, textZmeny, tvarUprav, UPOZORNENI, V_CENE } from "./report-texty";
import { rozdelRozpocet, souhrn } from "./souhrn";
import { zaznamStatistiky } from "./statistika";

const DATABAZE = Object.values(
  import.meta.glob<ProductRecord>("../../data/produkty/*.json", { eager: true, import: "default" }),
);

const kdoJe = (o: Person) => `${o.role === "dite" ? "dítě" : "dospělý"}${o.vek !== null ? `, ${o.vek} let` : ""}`;

// ---------- Krok 3: přehled plnění ----------

const JEDNOTKA: Record<Coverage["jednotka"], string> = { jednorazove: "Kč", denni: "Kč / den", mesicni: "Kč / měsíc" };

function klesani(p: Coverage, pocatek: string | null): string {
  if (!p.klesajici) return "";
  if (!p.rocniPokles) return "klesající částka";
  const dnes = aktualniCastka(p, pocatek, new Date());
  return `klesá o ${kc(p.rocniPokles)} ročně${dnes !== p.castka ? `, dnes ${kc(dnes)}` : ""}`;
}

/** Text o pevné nebo klesající částce; u známého poklesu i dnešní výše. */
function forma(p: Coverage, pocatek: string | null): string {
  const k = klesani(p, pocatek);
  return k ? k[0].toUpperCase() + k.slice(1) : p.kryjeSmrt || p.invaliditaStupne.length || p.typ === "zavazna_onemocneni" ? "Pevná částka" : "";
}

/** Věta pod seznamem: jak dlouho rizika platí a jak se vyplácejí. */
function patickaSeznamu(c: Contract, spolecna: string | null, vyjimky: boolean): string {
  const m = c.konecPojisteni?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const doba = spolecna
    ? /^do\b/i.test(spolecna)
      ? `Rizika platí ${spolecna}`
      : `Rizika jsou sjednaná na ${spolecna}`
    : m
      ? `Rizika platí do ${+m[3]}. ${+m[2]}. ${m[1]}`
      : "";
  const denni = c.osoby.some((o) => o.pojisteni.some((p) => p.jednotka !== "jednorazove"));
  const plneni = denni ? "plnění je jednorázové, pokud u částky není uvedeno jinak" : "plnění je jednorázové";
  const veta = doba ? `${doba}, ${plneni}.` : `${plneni[0].toUpperCase()}${plneni.slice(1)}.`;
  return `${veta}${vyjimky ? " Výjimky jsou vyznačené u řádku." : ""}`;
}

export function krokSmlouva(kam: HTMLElement, c: Contract, udaje: TypUdaje[], pokracovat: () => void) {
  let upravy = false;

  const seznam = () => {
    const spolecna = spolecnaDoba(c);
    let vyjimky = false;
    const castka = (p: Coverage) => kc(p.castka, JEDNOTKA[p.jednotka]);
    const stitek = (r: Polozka) => {
      if (!r.vyjimka) return "";
      vyjimky = true;
      return `<span class="cl-tag">${t(r.vyjimka)}</span>`;
    };
    /** Při opravě má každé pojištění pole pro částku a pojistné. */
    const vstupy = (i: number, j: number) => {
      const p = c.osoby[i].pojisteni[j];
      const vstup = (pole: string, hodnota: number | null, popis: string, jednotka: string) =>
        `<label class="cl-input"><span>${popis}</span><input type="text" inputmode="numeric" data-o="${i}" data-p="${j}" data-pole="${pole}" value="${tisice(hodnota)}" aria-label="${esc(popis)}: ${esc(p.nazev)}" /><span>${jednotka}</span></label>`;
      return `<div class="cl-inputs">${vstup("castka", p.castka, "Částka", JEDNOTKA[p.jednotka])}${vstup("pojistneMesicne", p.pojistneMesicne, "Pojistné", "Kč / měs.")}</div>`;
    };
    const polozka = (r: Polozka, i: number) => {
      const p = r.index === null ? null : c.osoby[i].pojisteni[r.index];
      return `<div class="cl-item${p ? "" : " none"}">
        <div class="cl-copy"><span class="cl-item-title">${t(r.nadpis)}${stitek(r)}</span>${r.pod ? `<span class="cl-orig">${t(r.pod)}</span>` : ""}</div>
        ${p && upravy ? vstupy(i, r.index!) : `<span class="cl-item-amount">${p ? castka(p) : "—"}</span>`}
      </div>`;
    };
    const skupina = (s: Skupina, i: number) => {
      const jedine = s.jedina ? s.polozky[0] : null;
      const vpravo =
        jedine && upravy
          ? vstupy(i, jedine.index!)
          : s.souhrn === null
            ? `<span class="cl-amount">—</span>`
            : "text" in s.souhrn
              ? `<span class="cl-amount soft">${s.souhrn.text}</span>`
              : `<span class="cl-amount">${kc(s.souhrn.castka, JEDNOTKA[s.souhrn.jednotka])}</span>`;
      return `<div class="cl-group${s.jedina && !jedine ? " none" : ""}">
        <div class="cl-group-head">
          <div class="cl-copy"><span class="cl-title">${t(s.nadpis)}${jedine ? stitek(jedine) : ""}</span>${s.pod ? `<span class="cl-sub">${t(s.pod)}</span>` : ""}</div>
          ${vpravo}
        </div>
        ${s.jedina ? "" : s.polozky.map((r) => polozka(r, i)).join("")}
      </div>`;
    };
    const osoby = c.osoby
      .map((o, i) => {
        const v = prehledOsoby(o, spolecna, (p) => forma(p, c.pocatekPojisteni));
        const n = v.nehodnocene.length;
        return `<div class="cl-person"><b>${t(o.oznaceni)}</b><span>· ${t(kdoJe(o))}</span></div>
          ${v.skupiny.map((s) => skupina(s, i)).join("")}
          ${
            n
              ? `<details class="cl-rest"${upravy ? " open" : ""}>
                  <summary>${ikona("chevron-down")}
                    <span class="cl-copy"><span class="cl-rest-title">${
                      n === 1 ? "Další připojištění nehodnotíme" : `Další ${n} připojištění nehodnotíme`
                    }</span><span class="cl-orig">${t(v.nehodnocene.map((r) => r.nadpis).join(", "))}</span></span>
                    <span class="cl-rest-link closed">Rozbalit</span><span class="cl-rest-link opened">Sbalit</span>
                  </summary>
                  ${v.nehodnocene.map((r) => polozka(r, i)).join("")}
                </details>`
              : ""
          }`;
      })
      .join("");
    return `<div class="coverage-list${upravy ? " editing" : ""}">
      <div class="cl-head"><span>Riziko</span><span>Pojistná částka</span></div>
      ${osoby}
      <div class="cl-foot">${ikona("calendar", 14)}<span>${t(patickaSeznamu(c, spolecna, vyjimky))}</span></div>
    </div>`;
  };

  const vykresli = () => {
    const maDite = c.osoby.some((o) => o.role === "dite");
    const meta = [c.pojistovna, c.produkt].filter(Boolean).join(" · ");
    kam.innerHTML = `
      <section class="step two-col">
        <div class="step-left">
          <div class="header-copy">
            <h1>Přehled plnění</h1>
            <p class="lead">Takhle AI přečetla vaši smlouvu. Zkontrolujte, že sedí s papírem, a pokračujte.</p>
          </div>
          ${
            meta || c.pojistneMesicne
              ? `<p class="contract-meta">${meta ? `<b>${t(meta)}</b>` : ""}${
                  c.pojistneMesicne ? `Celkové pojistné ${kc(c.pojistneMesicne)} měsíčně` : ""
                }</p>`
              : ""
          }
          ${
            udaje.length
              ? `<p class="leak-note" role="status">${ikona("circle-alert", 18)}<span>${t(
                  `V odeslaném textu si AI všimla údaje, který anonymizace přehlédla (${udaje.map((u) => TYPY_UDAJU[u].toLowerCase()).join(", ")}). Do výsledku se nedostal a neuložili jsme ho. Zapsali jsme si jen, o jaký typ údaje šlo a kde ve smlouvě stál, abychom to opravili.`,
                )}</span></p>`
              : ""
          }
          ${
            udaje.length && !maDite
              ? ""
              : `<p class="note">${udaje.length ? "" : "AI vidělo jen parametry smlouvy, bez jmen a rodných čísel."}${
                  maDite ? " U dětí hodnotíme jen závažná onemocnění a trvalé následky úrazu." : ""
                }</p>`
          }
          <div class="step-actions-col">
            <button type="button" class="btn primary full" id="pokracovat">Údaje sedí, pokračovat${ikona("arrow-right")}</button>
            <button type="button" class="btn secondary full" id="opravit">${
              upravy ? `Hotovo${ikona("check")}` : `Opravit údaj${ikona("pencil")}`
            }</button>
            ${import.meta.env.DEV ? `<button type="button" class="dev-link" id="stahnout-json">Stáhnout jako JSON</button>` : ""}
          </div>
        </div>
        ${seznam()}
      </section>`;

    $("pokracovat").addEventListener("click", pokracovat);
    $("opravit").addEventListener("click", () => {
      upravy = !upravy;
      vykresli();
      if (upravy) kam.querySelector<HTMLInputElement>("input[data-pole]")?.focus();
    });
    document
      .getElementById("stahnout-json")
      ?.addEventListener("click", () => stahni("smlouva.json", JSON.stringify(c, null, 2)));
    kam.querySelectorAll<HTMLInputElement>("input[data-pole]").forEach((inp) =>
      inp.addEventListener("change", () => {
        const p = c.osoby[+inp.dataset.o!].pojisteni[+inp.dataset.p!];
        const v = cislo(inp.value);
        if (Number.isNaN(v)) {
          inp.value = tisice(inp.dataset.pole === "castka" ? p.castka : p.pojistneMesicne);
          return;
        }
        if (inp.dataset.pole === "castka") p.castka = v ?? 0;
        else p.pojistneMesicne = v;
        inp.value = tisice(v);
      }),
    );
  };
  vykresli();
}

// ---------- Krok 4: situace domácnosti ----------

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
  const znacka = (povinne: boolean) =>
    povinne ? `<span class="req" aria-hidden="true">*</span>` : `<span class="opt">(nepovinné)</span>`;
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
        <p class="lead">${
          dospeli.length > 1 ? "Pár otázek o každém dospělém a o domácnosti." : "Devět otázek o příjmu a domácnosti."
        } Odpovědi se do AI neposílají.</p>
      </div>
      <details class="why">
        <summary>${ikona("lightbulb", 18)}<b>Proč to potřebujeme vědět</b><span class="teaser">· bez toho nejde smlouvu posoudit</span>
          <span class="lbl closed">Zobrazit</span><span class="lbl opened">Skrýt</span>${ikona("chevron-down", 18, "closed")}${ikona("chevron-up", 18, "opened")}</summary>
        <div class="why-body">
          <p>${t("Kvalitu smlouvy nejde posoudit bez znalosti vaší situace. Stejná pojistka může jedné domácnosti stačit a druhou nechat bez peněz. Vaše odpovědi nám řeknou, kolik byste při vážné události skutečně potřebovali.")}</p>
          <div class="why-example">
            <span class="lbl">Příklad</span>
            <span class="intro">${t("Pojištění závažných onemocnění na 230 000 Kč:")}</span>
            <div><span>Bez dluhů, bez dětí</span><b class="yes">stačí</b></div>
            <div><span>Hypotéka a dvě děti</span><b class="no">nestačí</b></div>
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
                  ? "Z příjmu spočítáme, o kolik peněz byste přišli při nemoci nebo invaliditě a kolik by z toho doplatil stát."
                  : "Každý dospělý má jiný příjem i jiný nárok na dávky od státu, proto se ptáme zvlášť.",
              )}</p>
            </div>
            <div class="fields">
              ${vyber(`status-${i}`, "Zdroj příjmu", STATUSY, p?.status ?? "zamestnanec")}
              ${pole(`prijem-${i}`, "Čistý měsíční příjem", p?.prijem, "Kč", true, "Na rodičovské uveďte očekávaný příjem po návratu.")}
              ${pole(`vek-${i}`, "Věk", o.vek, "let", true)}
              ${pole(`vz-${i}`, "OSVČ: vyměřovací základ", p?.vymerovaciZaklad, "Kč", false, "Bez něj použijeme odhad.")}
              ${vyber(`nem-${i}`, "OSVČ: nemocenské pojištění", [["ne", "Ne"], ["ano", "Ano"]], p?.nemocenske ? "ano" : "ne")}
            </div>
          </div>`;
        })
        .join("")}
      <div class="group">
        <div class="group-label">
          <h2>Domácnost</h2>
          <p class="why-text">${t("Výdaje a dluhy ukazují, kolik domácnost potřebuje, aby vyšla. Úspory část výpadku pokryjí a věk dětí určuje, jak dlouho by vás rodina potřebovala.")}</p>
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
            <span>${t("Uložíme jen hrubý souhrn: pojišťovnu, produkt, zaokrouhlené částky a pásma věku, příjmu a výdajů. Žádné jméno ani přesné údaje. Z těchto dat vznikají přehledy o tom, jak jsou lidé v Česku pojištění. Můžete to vypnout.")}</span>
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

const TRIDA = { ok: "ok", hrana: "edge", nedostatecne: "bad", info: "" };

function nalezHtml(n: Finding): string {
  const podil = (x: number) => (n.optimum > 0 ? Math.min(100, (x / n.optimum) * 100).toFixed(2) : "0");
  const { vpravo, doplneni, mate } = popisNalezu(n);
  return `<div class="result ${TRIDA[n.stav]}">
    <div class="result-copy">
      <div class="title-row"><h4>${t(n.riziko)}</h4><span class="badge ${TRIDA[n.stav]}">${POPISKY[n.stav]}</span></div>
      <p>${t(n.text)}${doplneni}</p>
    </div>
    <div class="bar-col">
      <div class="bar"><i class="have" style="width: ${podil(n.ma)}%"></i>${
        n.minimum > 0 && n.optimum > 0 ? `<i class="min" style="left: ${podil(n.minimum)}%"></i>` : ""
      }</div>
      <div class="bar-nums"><b>${mate}</b><span>${vpravo}</span></div>
    </div>
  </div>`;
}

/** Podmínky, které uživatel nahrál k této smlouvě; žijí jen v paměti stránky. */
const NAHRANE = new WeakMap<Contract, ProductRecord>();

function podminkyHtml(c: Contract): string {
  const zDatabaze = najdiProdukt(c, DATABAZE);
  const zaznam = zDatabaze ?? NAHRANE.get(c);
  if (!zaznam) {
    return `<div class="panel wide no-print" id="podminky">
      <h2>Zpřesněte výsledek pojistnými podmínkami</h2>
      <p>${t("Podmínky tohoto produktu zatím v databázi nemáme, výluky a omezení proto report neukazuje. Pokud je máte v PDF (pojišťovna je posílá spolu se smlouvou), nahrajte je a doplníme, kdy pojišťovna plní a kdy ne.")}</p>
      <p>${t("Pojistné podmínky jsou obecný dokument bez vašich údajů. Jejich text se odešle AI ke čtení. Samotný dokument neukládáme; uložíme jen přehled výluk, který z něj vznikne, aby ho po naší kontrole mohli využít další lidé se stejným produktem. Smlouvu sem nenahrávejte.")}</p>
      <div class="upload-row">
        <button type="button" class="btn secondary" id="nahrat-podminky">Nahrát pojistné podmínky (PDF)</button>
        <input type="file" id="soubor-podminek" accept="application/pdf,.pdf" hidden />
        <span class="form-error" id="chyba-podminek" role="alert"></span>
      </div>
    </div>`;
  }
  const p = podminkyProSmlouvu(c, zaznam);
  return `<div class="panel wide" id="podminky"><h2>Co říkají pojistné podmínky</h2>
    <p>${
      zDatabaze
        ? t(`${p.produkt}, verze ${p.verze}. Ověřte, že vaše smlouva odkazuje na stejnou verzi.`)
        : t(`${p.produkt}${p.verze ? `, ${p.verze}` : ""}. Tento přehled vytvořila AI z dokumentu, který jste nahráli, a nikdo ho nekontroloval. Berte ho jako vodítko a důležité body si ověřte v uvedených článcích podmínek.`)
    }</p>
    ${p.poznamky
      .filter((n) => n.dobre.length || n.pozor.length)
      .map(
        (n) => `<h3>${t(n.nadpis)}</h3>
          ${n.dobre.length ? `<ul>${n.dobre.map((x) => `<li>${t(x)}</li>`).join("")}</ul>` : ""}
          ${n.pozor.length ? `<p><strong>Na co si dát pozor:</strong></p><ul>${n.pozor.map((x) => `<li>${t(x)}</li>`).join("")}</ul>` : ""}`,
      )
      .join("")}
  </div>`;
}

/** Nahrání podmínek: text se vytáhne v prohlížeči a po kontrole odešle ke čtení. */
function nahraniPodminek(c: Contract) {
  const tlacitko = document.getElementById("nahrat-podminky") as HTMLButtonElement | null;
  if (!tlacitko) return;
  const vstup = $<HTMLInputElement>("soubor-podminek");
  const chyba = (zprava: string) => {
    $("chyba-podminek").textContent = zprava;
    tlacitko.disabled = false;
    tlacitko.textContent = "Nahrát pojistné podmínky (PDF)";
    vstup.value = "";
  };
  tlacitko.addEventListener("click", () => vstup.click());
  vstup.addEventListener("change", async () => {
    const file = vstup.files?.[0];
    if (!file) return;
    $("chyba-podminek").textContent = "";
    tlacitko.disabled = true;
    tlacitko.textContent = "Čtu dokument…";
    try {
      if (file.size > 20 * 1024 * 1024) return chyba("Soubor je větší než 20 MB.");
      const { extractText } = await import("../jadro/pdf");
      const text = await extractText(await file.arrayBuffer());
      if (text.replace(/\s/g, "").length < 2000) return chyba("V souboru není čitelný text. Naskenované podmínky zatím neumíme přečíst.");
      if (vypadaJakoSmlouva(text)) return chyba("V dokumentu je rodné číslo, vypadá to na smlouvu. Nahrajte prosím jen pojistné podmínky.");
      if (text.length > MAX_ZNAKU_PODMINEK) return chyba("Dokument je příliš dlouhý. Nahrajte jen podmínky svého produktu.");
      tlacitko.textContent = "AI čte podmínky, může to trvat i dvě minuty…";
      const res = await fetch("/api/podminky", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, typy: typySmlouvy(c) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) return chyba(data?.chyba ?? "Podmínky se nepodařilo přečíst. Zkuste to prosím znovu.");
      const podminky = PodminkySchema.parse(data);
      if (!podminky.jsouToPodminky) return chyba("Tento dokument nevypadá jako pojistné podmínky životního pojištění.");
      NAHRANE.set(c, naZaznam(podminky, c));
      $("podminky").outerHTML = podminkyHtml(c);
      $("podminky").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      chyba(
        e instanceof TypeError
          ? "Server není dostupný. Zkontrolujte připojení a zkuste to znovu."
          : "Podmínky se nepodařilo přečíst. Zkuste to prosím znovu.",
      );
    }
  });
}

export function krokVysledek(kam: HTMLElement, c: Contract, report: Report, dalsi: () => void) {
  const pocet = (s: string) => report.nalezy.filter((n) => n.stav === s).length;
  const osoby = [...new Set(report.nalezy.map((n) => n.osoba))];
  const s = souhrn(report, c.pojistneMesicne);
  const zmena = textZmeny;
  const nutne = s.kroky.filter((k) => k.druh === "navysit" || k.druh === "zrusit");
  const keZvazeni = s.kroky.filter((k) => k.druh === "zvazit");

  const poUpravach = s.novePojistne;
  const lzeRozdelit = poUpravach !== null && rozdelRozpocet(report.nalezy, 1e9).polozky.length > 0;
  const vychoziRozpocet = Math.max(c.pojistneMesicne ?? 0, poUpravach ?? 0);

  kam.innerHTML = `
    <section class="step">
      <div class="header-copy"><h1>Jak na tom vaše smlouva je</h1></div>
      <div class="verdict-row">
        <div class="verdict-card">
          <h2>${t(s.veta)}</h2>
          <div class="counts">
            <div class="ok"><b>${pocet("ok")}</b>V pořádku</div>
            <div class="edge"><b>${pocet("hrana")}</b>Na hraně</div>
            <div class="bad"><b>${pocet("nedostatecne")}</b>Nedostatečné</div>
          </div>
        </div>
        <div class="fix-card">
          <span class="fix-eyebrow">Navrhované úpravy</span>
          <h2>${nutne.length ? `${nutne.length} ${tvarUprav(nutne.length)} za celou smlouvu` : "Žádná úprava není nutná"}</h2>
          ${
            nutne.length
              ? `<div class="fix-list">${nutne
                  .map((k) => `<span>${t(k.text)} <span class="price">(${zmena(k.mesicne)})</span></span>`)
                  .join("")}</div>
                 <p class="fix-total">${
                   s.bilance !== null
                     ? `<b>Dopad na pojistné: ${zmena(s.bilance)}</b>${
                         s.novePojistne !== null && c.pojistneMesicne
                           ? `z ${kc(c.pojistneMesicne)} na zhruba ${kc(s.novePojistne)}`
                           : ""
                       }`
                     : t("Celkový dopad na pojistné neumíme spočítat, protože smlouva neuvádí ceny jednotlivých pojištění.")
                 }</p>`
              : `<div class="fix-list"><span>${t("Všechna hodnocená rizika pokrývají aspoň nezbytné minimum.")}</span></div>`
          }
        </div>
      </div>
      ${
        lzeRozdelit
          ? `<div class="panel no-print-empty">
               <h2>Kam dát další peníze</h2>
               <p>${t("Zadejte, kolik chcete za pojištění platit celkem. Částku nad nutné úpravy rozdělíme mezi rizika, kde krytí nejvíc zaostává za plnou náhradou příjmu.")}</p>
               <div class="budget-row">
                 <div class="field"><label for="rozpocet">Měsíční pojistné celkem</label>
                   <div class="input"><input type="text" inputmode="numeric" id="rozpocet" value="${tisice(vychoziRozpocet)}" autocomplete="off" /><span class="unit">Kč</span></div></div>
                 <div id="rozpocet-vysledek"></div>
               </div>
             </div>`
          : keZvazeni.length
            ? `<div class="panel"><h2>Ke zvážení</h2>
                 <p>${t("Tyto úpravy nejsou nezbytné. Přiblížily by krytí plné náhradě příjmu; kolik přidat, záleží na rozpočtu.")}</p>
                 <ul>${keZvazeni.map((k) => `<li>${t(k.text)} <span class="price">(${zmena(k.mesicne)})</span></li>`).join("")}</ul></div>`
            : ""
      }
      ${osoby
        .map(
          (o) => `<div class="detail-card">
            <div class="detail-head">
              <h3>Podrobné hodnocení · ${t(o)}</h3>
              <div class="legend"><span><i class="sw have"></i>Máte</span><span><i class="sw min"></i>Minimum</span><span><i class="sw opt"></i>Optimum</span></div>
            </div>
            ${report.nalezy
              .filter((n) => n.osoba === o)
              .map(nalezHtml)
              .join("")}
          </div>`,
        )
        .join("")}
      <div class="notes">
        ${
          report.varovani.length
            ? `<div class="panel"><h2>Na co si dát pozor</h2><ul>${report.varovani.map((v) => `<li>${t(v)}</li>`).join("")}</ul></div>`
            : ""
        }
        <div class="panel"><h2>Z čeho hodnocení vychází</h2><ul>${report.predpoklady.map((p) => `<li>${t(p)}</li>`).join("")}</ul></div>
        ${podminkyHtml(c)}
      </div>
      <p class="disclaimer">${ikona("circle-alert", 18)}<span>${t(
        UPOZORNENI,
      )}</span></p>
      <div class="step-actions">
        <span>Smlouva a odpovědi se smažou po zavření okna.</span>
        <button type="button" class="btn secondary" id="dalsi">Zkontrolovat další smlouvu${ikona("rotate-ccw")}</button>
        <button type="button" class="btn primary" id="pdf">Stáhnout report (PDF)${ikona("download")}</button>
      </div>
      <p class="form-error pdf-error" id="chyba-pdf" role="alert"></p>
      ${ohlasHtml()}
    </section>`;

  $("dalsi").addEventListener("click", dalsi);
  nahraniPodminek(c);
  ohlasChovani();
  // Rozdělení rozpočtu, jak ho má uživatel právě zadané; přenáší se do PDF.
  let rozpocet: DataReportu["rozpocet"] = null;
  const tlacitko = $<HTMLButtonElement>("pdf");
  const popisek = tlacitko.innerHTML;
  tlacitko.addEventListener("click", async () => {
    tlacitko.disabled = true;
    tlacitko.textContent = "Připravuji PDF…";
    $("chyba-pdf").textContent = "";
    try {
      const zDatabaze = najdiProdukt(c, DATABAZE);
      const zaznam = zDatabaze ?? NAHRANE.get(c);
      const p = zaznam ? podminkyProSmlouvu(c, zaznam) : null;
      await stahniReport({
        contract: c,
        report,
        rozpocet,
        podminky: p && {
          uvod: zDatabaze
            ? `${p.produkt}, verze ${p.verze}. Ověřte, že vaše smlouva odkazuje na stejnou verzi.`
            : `${p.produkt}${p.verze ? `, ${p.verze}` : ""}. Tento přehled vytvořila AI z dokumentu, který jste nahráli, a nikdo ho nekontroloval. Berte ho jako vodítko a důležité body si ověřte v uvedených článcích podmínek.`,
          poznamky: p.poznamky,
        },
        dnes: new Date(),
      });
      zaznamenej("pdf");
    } catch {
      $("chyba-pdf").textContent = "PDF se nepodařilo vytvořit. Zkuste to znovu, nebo stránku vytiskněte do PDF z prohlížeče.";
    }
    tlacitko.disabled = false;
    tlacitko.innerHTML = popisek;
  });

  if (lzeRozdelit && poUpravach !== null) {
    const vstup = $<HTMLInputElement>("rozpocet");
    const prekresli = () => {
      const cil = cislo(vstup.value) || 0;
      const volne = cil - poUpravach;
      const { polozky, vycerpano } = rozdelRozpocet(report.nalezy, volne);
      rozpocet = volne >= 0 && polozky.length ? { polozky, celkem: poUpravach + vycerpano } : null;
      $("rozpocet-vysledek").innerHTML =
        volne < 0
          ? `<p>Samotné nutné úpravy vyjdou na zhruba ${kc(poUpravach)} měsíčně, tedy o ${kc(-volne)} víc.</p>`
          : !polozky.length
            ? `<p>Po nutných úpravách zbývá ${kc(volne)} měsíčně, což na další krok navýšení nestačí.</p>`
            : `<ul>${polozky
                .map(
                  (p) =>
                    `<li>${t(p.osoba)}: ${t(p.riziko)} – navýšit o dalších ${kc(p.navyseni, p.jednotka)} na ${kc(p.vysledne, p.jednotka)} <span class="price">(${p.mesicne === 0 ? V_CENE : `+${kc(p.mesicne)} měsíčně`})</span></li>`,
                )
                .join("")}</ul>
               <p><strong>Pojistné po všech úpravách: zhruba ${kc(poUpravach + vycerpano)} měsíčně.</strong></p>`;
    };
    vstup.addEventListener("input", prekresli);
    prekresli();
  }
}

export { evaluate };
