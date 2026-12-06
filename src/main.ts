import "@fontsource-variable/newsreader";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "./style.css";
import { DEMO_CONTRACT, DEMO_PROFILE } from "./demo";
import { evaluate, type AdultProfile, type Profile, type Report, type StatusPrijmu } from "./evaluate";
import { rozdelRozpocet, souhrn } from "./souhrn";
import { najdiProdukt, podminkyProSmlouvu, type ProductRecord } from "./produkty";
import { redact } from "./redact";
import { aktualniCastka, ContractSchema, type Contract, type Coverage } from "./schema";

const $ = (id: string) => document.getElementById(id)!;
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const kc = (x: number, jednotka = "Kč") => `${Math.round(x).toLocaleString("cs-CZ")} ${jednotka}`;

const DATABAZE = Object.values(
  import.meta.glob<ProductRecord>("../data/produkty/*.json", { eager: true, import: "default" }),
);

let contract: Contract | null = null;

/** Uloží text do souboru v počítači uživatele; jen pro vývoj a testování modelů. */
function stahni(nazev: string, obsah: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([obsah], { type: "text/plain;charset=utf-8" }));
  a.download = nazev;
  a.click();
  URL.revokeObjectURL(a.href);
}

function ukaz(id: string) {
  const el = $(id);
  el.hidden = false;
  const zpomalit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: zpomalit ? "auto" : "smooth", block: "start" });
  // Postup: aktuální je poslední zobrazený krok, předchozí jsou hotové.
  const kroky = [...document.querySelectorAll<HTMLElement>("#kroky li")];
  const posledni = kroky.reduce((max, li, i) => ($(li.dataset.krok!).hidden ? max : i), 0);
  kroky.forEach((li, i) => {
    li.toggleAttribute("data-hotovo", i < posledni);
    if (i === posledni) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
}

const nadpis = (cislo: number, text: string) =>
  `<h2><span class="no">Krok ${cislo} z 5</span>${text}</h2>`;

// Krok 1: nahrání
function krokNahrani() {
  $("krok-nahrani").innerHTML = `
    ${nadpis(1, "Nahrajte smlouvu")}
    <label class="dropzone" id="zona">
      <strong>Vyberte PDF se smlouvou</strong>
      <span>Nebo ho sem přetáhněte. Hodí se smlouva, návrh i výpis z klientského portálu; naskenované dokumenty zatím přečíst neumíme.</span>
      <input type="file" id="soubor" accept="application/pdf" />
    </label>
    <div class="actions"><button class="secondary" id="demo">Nemáte smlouvu po ruce? Vyzkoušejte ukázkovou</button></div>
    <div class="error" id="chyba-nahrani"></div>`;
  $("soubor").addEventListener("change", async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    $("chyba-nahrani").textContent = "";
    try {
      const { extractText } = await import("./pdf");
      const text = await extractText(await file.arrayBuffer());
      if (text.replace(/\s/g, "").length < 200) {
        $("chyba-nahrani").textContent =
          "V souboru není čitelný text. Jde nejspíš o naskenovanou smlouvu.";
        return;
      }
      krokNahled(text);
    } catch {
      $("chyba-nahrani").textContent = "Soubor se nepodařilo přečíst.";
    }
  });
  const zona = $("zona");
  for (const typ of ["dragenter", "dragover"]) {
    zona.addEventListener(typ, (e) => {
      e.preventDefault();
      zona.classList.add("over");
    });
  }
  for (const typ of ["dragleave", "drop"]) zona.addEventListener(typ, () => zona.classList.remove("over"));
  zona.addEventListener("drop", (e) => {
    e.preventDefault();
    const soubory = (e as DragEvent).dataTransfer?.files;
    if (!soubory?.length) return;
    const vstup = $("soubor") as HTMLInputElement;
    vstup.files = soubory;
    vstup.dispatchEvent(new Event("change"));
  });
  $("demo").addEventListener("click", () => {
    contract = structuredClone(DEMO_CONTRACT);
    krokSmlouva();
    krokDotaznik(DEMO_PROFILE);
  });
}

// Krok 2: náhled odesílaného textu
function krokNahled(puvodni: string) {
  const { text, odstraneno } = redact(puvodni);
  const chips = Object.entries(odstraneno)
    .map(([druh, n]) => `<span class="chip">${esc(druh)}: ${n}</span>`)
    .join("");
  $("krok-nahled").innerHTML = `
    ${nadpis(2, "Zkontrolujte, co se odešle")}
    <p>Z textu smlouvy jsme odstranili osobní údaje. K rozpoznání se odešle jen text níže. Pokud v něm vidíte něco, co odeslat nechcete, smažte to.</p>
    <div class="chips">${chips}</div>
    <textarea id="nahled" spellcheck="false" aria-label="Text, který se odešle k rozpoznání">${esc(text)}</textarea>
    <div class="actions"><button id="odeslat">Odeslat k rozpoznání</button>${
      import.meta.env.DEV ? `<button class="secondary" id="stahnout-text">Stáhnout text</button>` : ""
    }</div>
    <div class="error" id="chyba-nahled"></div>`;
  ukaz("krok-nahled");
  document
    .getElementById("stahnout-text")
    ?.addEventListener("click", () => stahni("smlouva.txt", ($("nahled") as HTMLTextAreaElement).value));
  $("odeslat").addEventListener("click", async () => {
    const btn = $("odeslat") as HTMLButtonElement;
    btn.disabled = true;
    btn.textContent = "Rozpoznávám smlouvu…";
    $("chyba-nahled").textContent = "";
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: ($("nahled") as HTMLTextAreaElement).value }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.chyba ?? "Rozpoznání selhalo.");
      contract = ContractSchema.parse(data);
      krokSmlouva();
      krokDotaznik();
    } catch (e) {
      $("chyba-nahled").textContent =
        e instanceof TypeError
          ? "Server pro rozpoznání není dostupný."
          : e instanceof Error && e.name !== "ZodError"
            ? e.message
            : "Odpověď se nepodařilo zpracovat.";
    } finally {
      btn.disabled = false;
      btn.textContent = "Odeslat k rozpoznání";
    }
  });
}

const TYPY: Record<Coverage["typ"], string> = {
  smrt: "smrt",
  invalidita: "invalidita",
  zavazna_onemocneni: "závažná onemocnění",
  pracovni_neschopnost: "pracovní neschopnost",
  trvale_nasledky: "trvalé následky úrazu",
  denni_odskodne: "denní odškodné",
  hospitalizace: "hospitalizace",
  jine: "nehodnotí se",
};

function klesaniPopis(p: Coverage, pocatek: string | null): string {
  if (!p.rocniPokles) return "klesající";
  const dnes = aktualniCastka(p, pocatek, new Date());
  return `klesá o ${kc(p.rocniPokles)} ročně${dnes !== p.castka ? `, dnes ${kc(dnes)}` : ""}`;
}

/** Jak pojištění vstupuje do hodnocení; uživatel podle toho pozná špatné zařazení. */
function kryti(p: Coverage): string {
  const casti: string[] = [];
  if (p.kryjeSmrt) casti.push("smrt");
  if (p.invaliditaStupne.length) {
    casti.push(`invalidita ${p.invaliditaStupne.map((x) => ["I.", "II.", "III."][x - 1]).join(", ")} st.`);
  }
  return casti.length ? casti.join(" + ") : TYPY[p.typ];
}

// Krok 3: rozpoznaná smlouva
function krokSmlouva() {
  if (!contract) return;
  const c = contract;
  const osoby = c.osoby
    .map(
      (o, i) => `
      <h4>${esc(o.oznaceni)} · ${o.role === "dite" ? "dítě" : "dospělý"}${o.vek !== null ? `, ${o.vek} let` : ""}</h4>
      <div class="table-wrap"><table>
        <tr><th>Pojištění</th><th>Počítáme jako</th><th class="num">Částka (Kč)</th><th class="num">Pojistné (Kč/měs.)</th></tr>
        ${o.pojisteni
          .map(
            (p, j) => `<tr>
              <td>${esc(p.nazev)}${p.klesajici ? ` <span class='hint'>(${esc(klesaniPopis(p, c.pocatekPojisteni))})</span>` : ""}</td>
              <td class="hint">${esc(kryti(p))}</td>
              <td class="num"><input type="number" min="0" data-o="${i}" data-p="${j}" data-pole="castka" value="${p.castka}" aria-label="Částka: ${esc(p.nazev)}" /></td>
              <td class="num"><input type="number" min="0" data-o="${i}" data-p="${j}" data-pole="pojistneMesicne" value="${p.pojistneMesicne ?? ""}" aria-label="Pojistné: ${esc(p.nazev)}" /></td>
            </tr>`,
          )
          .join("")}
      </table></div>`,
    )
    .join("");
  $("krok-smlouva").innerHTML = `
    ${nadpis(3, "Zkontrolujte rozpoznané údaje")}
    <p class="meta">${esc(c.pojistovna ?? "Pojišťovna neuvedena")} · ${esc(c.produkt ?? "produkt neuveden")}${
      c.pojistneMesicne ? ` · ${kc(c.pojistneMesicne)} měsíčně` : ""
    }</p>
    <p class="hint">Porovnejte čísla se smlouvou a případné chyby opravte.</p>
    ${osoby}
    ${import.meta.env.DEV ? `<div class="actions"><button class="secondary" id="stahnout-json">Stáhnout jako JSON</button></div>` : ""}`;
  document
    .getElementById("stahnout-json")
    ?.addEventListener("click", () => stahni("smlouva.json", JSON.stringify(c, null, 2)));
  $("krok-smlouva")
    .querySelectorAll<HTMLInputElement>("input[data-pole]")
    .forEach((inp) =>
      inp.addEventListener("change", () => {
        const p = c.osoby[+inp.dataset.o!].pojisteni[+inp.dataset.p!];
        const v = inp.value === "" ? null : Number(inp.value);
        if (inp.dataset.pole === "castka") p.castka = v ?? 0;
        else p.pojistneMesicne = v;
      }),
    );
  ukaz("krok-smlouva");
}

// Krok 4: dotazník
function krokDotaznik(predvyplneno?: Profile) {
  if (!contract) return;
  const dospeli = contract.osoby.filter((o) => o.role === "dospely");
  const maDite = contract.osoby.some((o) => o.role === "dite");
  const nejmladsi = Math.min(
    ...contract.osoby.filter((o) => o.role === "dite" && o.vek !== null).map((o) => o.vek!),
  );
  const pole = (id: string, popis: string, hodnota: number | string | null | undefined, napoveda = "") =>
    `<label>${esc(popis)}<input type="number" min="0" id="${id}" value="${hodnota ?? ""}" />${
      napoveda ? `<span class="hint">${esc(napoveda)}</span>` : ""
    }</label>`;
  const statusy: [StatusPrijmu, string][] = [
    ["zamestnanec", "Zaměstnanec"],
    ["osvc", "OSVČ"],
    ["rodicovska", "Mateřská / rodičovská"],
    ["bez_prijmu", "Bez příjmu"],
  ];
  $("krok-dotaznik").innerHTML = `
    ${nadpis(4, "Popište svou domácnost")}
    <p class="hint">Tyto údaje zůstávají ve vašem prohlížeči a nikam se neodesílají.</p>
    ${dospeli
      .map((o, i) => {
        const p = predvyplneno?.dospeli[i];
        return `<h4>${esc(o.oznaceni)}</h4><div class="grid">
          <label>Zdroj příjmu<select id="status-${i}">${statusy
            .map(([v, t]) => `<option value="${v}" ${p?.status === v ? "selected" : ""}>${t}</option>`)
            .join("")}</select></label>
          ${pole(`prijem-${i}`, "Čistý měsíční příjem (Kč)", p?.prijem, "Na rodičovské uveďte očekávaný příjem po návratu do práce.")}
          ${pole(`vz-${i}`, "OSVČ: měsíční vyměřovací základ (Kč)", p?.vymerovaciZaklad, "Nepovinné. Bez něj použijeme odhad.")}
          <label>OSVČ: platíte si nemocenské pojištění?<select id="nem-${i}">
            <option value="ne">Ne</option><option value="ano" ${p?.nemocenske ? "selected" : ""}>Ano</option></select></label>
        </div>`;
      })
      .join("")}
    <h4>Domácnost</h4>
    <div class="grid">
      ${pole("vydaje", "Měsíční výdaje včetně splátek (Kč)", predvyplneno?.vydaje)}
      ${pole("splatky", "Z toho splátky úvěrů (Kč)", predvyplneno?.splatky)}
      ${pole("dluhy", "Zbývající dluhy celkem (Kč)", predvyplneno?.dluhy)}
      ${pole("rezervy", "Úspory a investice (Kč)", predvyplneno?.rezervy)}
      ${pole("dite", "Věk nejmladšího dítěte", predvyplneno?.vekNejmladsihoDitete ?? (maDite && isFinite(nejmladsi) ? nejmladsi : ""), "Bez dětí nechte prázdné.")}
    </div>
    <div class="actions"><button id="vyhodnotit">Vyhodnotit smlouvu</button></div>
    <div class="error" id="chyba-dotaznik"></div>`;
  ukaz("krok-dotaznik");
  const cislo = (id: string) => {
    const v = ($(id) as HTMLInputElement).value;
    return v === "" ? null : Number(v);
  };
  $("vyhodnotit").addEventListener("click", () => {
    const profil: Profile = {
      dospeli: dospeli.map(
        (_, i): AdultProfile => ({
          status: ($(`status-${i}`) as HTMLSelectElement).value as StatusPrijmu,
          prijem: cislo(`prijem-${i}`) ?? 0,
          vymerovaciZaklad: cislo(`vz-${i}`),
          nemocenske: ($(`nem-${i}`) as HTMLSelectElement).value === "ano",
        }),
      ),
      vydaje: cislo("vydaje") ?? 0,
      splatky: cislo("splatky") ?? 0,
      dluhy: cislo("dluhy") ?? 0,
      rezervy: cislo("rezervy") ?? 0,
      vekNejmladsihoDitete: cislo("dite"),
    };
    if (!profil.vydaje || profil.dospeli.every((d) => !d.prijem)) {
      $("chyba-dotaznik").textContent = "Vyplňte alespoň příjem a měsíční výdaje.";
      return;
    }
    $("chyba-dotaznik").textContent = "";
    krokReport(evaluate(contract!, profil));
  });
}

// Krok 5: report
const V_CENE = "v ceně navýšení jiného stupně";
const POPISKY = { ok: "V pořádku", hrana: "Na hraně", nedostatecne: "Nedostatečné", info: "Informace" };

function krokReport(report: Report) {
  const pocet = (s: string) => report.nalezy.filter((n) => n.stav === s).length;
  const osoby = [...new Set(report.nalezy.map((n) => n.osoba))];
  const usporyCelkem = report.uspory.reduce((s, u) => s + u.pojistne, 0);
  const nedostatky = report.nalezy.filter((n) => n.stav === "nedostatecne");
  const cenaDoplneni = nedostatky.reduce((s, n) => s + (n.cenaDoplneni ?? 0), 0);

  const s = souhrn(report, contract?.pojistneMesicne ?? null);
  const zmena = (x: number | null) =>
    x === null ? "cenu určí pojišťovna" : `${x > 0 ? "+" : x < 0 ? "−" : ""}${kc(Math.abs(x))} měsíčně`;
  const krokyHtml = (druh: string) =>
    s.kroky
      .filter((k) => k.druh === druh)
      .map((k) => `<li><span>${esc(k.text)}</span><span class="amount">${k.mesicne === 0 ? V_CENE : zmena(k.mesicne)}</span></li>`)
      .join("");
  const povinne = krokyHtml("navysit") + krokyHtml("zrusit");

  const poUpravach = s.novePojistne;
  const lzeRozdelit = poUpravach !== null && rozdelRozpocet(report.nalezy, 1e9).polozky.length > 0;
  const vychoziRozpocet = Math.max(contract?.pojistneMesicne ?? 0, poUpravach ?? 0);

  $("krok-report").innerHTML = `
    ${nadpis(5, "Výsledek")}
    <p class="verdict">${esc(s.veta)}</p>
    <dl class="tally">
      <div><dd>${pocet("ok")}</dd><dt><span class="status ok">V pořádku</span></dt></div>
      <div><dd>${pocet("hrana")}</dd><dt><span class="status hrana">Na hraně</span></dt></div>
      <div><dd>${pocet("nedostatecne")}</dd><dt><span class="status nedostatecne">Nedostatečné</span></dt></div>
    </dl>
    ${
      s.problemy.length
        ? `<h3>${s.problemy.length === 1 ? "Hlavní problém" : "Hlavní problémy"}</h3>
           <ol class="problems">${s.problemy
             .map((p) => `<li><div><strong>${esc(p.nadpis)}</strong>${esc(p.text)}</div></li>`)
             .join("")}</ol>`
        : ""
    }
    ${
      povinne
        ? `<h3>Navrhované úpravy</h3>
           <ul class="ledger">${povinne}</ul>
           ${
             s.bilance !== null
               ? `<p class="total"><span>Dopad na pojistné${
                   s.novePojistne !== null && contract?.pojistneMesicne
                     ? `<small>z ${kc(contract.pojistneMesicne)} na zhruba ${kc(s.novePojistne)} měsíčně</small>`
                     : ""
                 }</span><span class="amount">${zmena(s.bilance)}</span></p>`
               : `<p class="hint">Celkový dopad na pojistné neumíme spočítat, protože smlouva neuvádí ceny jednotlivých pojištění.</p>`
           }`
        : ""
    }
    ${
      lzeRozdelit
        ? `<h3>Kam dát další peníze</h3>
           <p class="hint">Zadejte, kolik chcete za pojištění platit celkem. Částku nad nutné úpravy rozdělíme mezi rizika, kde krytí nejvíc zaostává za plnou náhradou příjmu.</p>
           <label class="budget">Měsíční pojistné celkem (Kč)<input type="number" min="0" step="50" id="rozpocet" value="${vychoziRozpocet}" /></label>
           <div id="rozpocet-vysledek"></div>`
        : krokyHtml("zvazit")
          ? `<h3>Ke zvážení</h3><p class="hint">Tyto úpravy nejsou nezbytné. Přiblížily by krytí plné náhradě příjmu; kolik přidat, záleží na rozpočtu.</p><ul class="ledger">${krokyHtml("zvazit")}</ul>`
          : ""
    }
    <h3>Podrobné hodnocení</h3>
    <p class="hint">Pruh ukazuje dnešní krytí. Svislá čárka je minimum, pravý konec pruhu optimum.</p>
    ${osoby
      .map(
        (o) => `<h4>${esc(o)}</h4>${report.nalezy
          .filter((n) => n.osoba === o)
          .map(
            (n) => `<div class="finding">
              <div class="finding-head"><strong>${esc(n.riziko)}</strong><span class="status ${n.stav}">${POPISKY[n.stav]}</span></div>
              <div>
                ${meridlo(n)}
                <dl class="figures">
                  <div><dt>Máte</dt><dd>${kc(n.ma, n.jednotka)}</dd></div>
                  <div><dt>Minimum</dt><dd>${kc(n.minimum, n.jednotka)}</dd></div>
                  <div><dt>Optimum</dt><dd>${kc(n.optimum, n.jednotka)}</dd></div>
                </dl>
              </div>
              ${
                n.stav === "nedostatecne"
                  ? `<p class="gap">K minimu chybí ${kc(n.minimum - n.ma, n.jednotka)}${
                      n.cenaDoplneni === 0 ? `, doplní ho navýšení jiného stupně` : n.cenaDoplneni !== null ? `, doplnění vyjde zhruba na ${kc(n.cenaDoplneni)} měsíčně` : ""
                    }.</p>`
                  : ""
              }
              <p class="note">${esc(n.text)}</p>
            </div>`,
          )
          .join("")}`,
      )
      .join("")}
    ${
      report.uspory.length
        ? `<h3>Kde platíte za málo užitku</h3>
           <p>Tato pojištění kryjí drobné částky, které domácnost neohrozí. Dohromady stojí ${kc(usporyCelkem)} měsíčně${
             cenaDoplneni ? ` a doplnění nedostatečných rizik vyjde zhruba na ${kc(cenaDoplneni)} měsíčně` : ""
           }.</p>
           <ul class="ledger">${report.uspory.map((u) => `<li><span>${esc(u.osoba)}: ${esc(u.nazev)}</span><span class="amount">${kc(u.pojistne)} měsíčně</span></li>`).join("")}</ul>`
        : ""
    }
    ${report.varovani.length ? `<h3>Na co si dát pozor</h3><ul>${report.varovani.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>` : ""}
    ${podminkyHtml()}
    <h3>Z čeho hodnocení vychází</h3>
    <ul class="hint">${report.predpoklady.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;
  ukaz("krok-report");

  if (lzeRozdelit && poUpravach !== null) {
    const vstup = $("rozpocet") as HTMLInputElement;
    const prekresli = () => {
      const cil = Number(vstup.value) || 0;
      const volne = cil - poUpravach;
      const { polozky, vycerpano } = rozdelRozpocet(report.nalezy, volne);
      $("rozpocet-vysledek").innerHTML =
        volne < 0
          ? `<p>Samotné nutné úpravy vyjdou na zhruba ${kc(poUpravach)} měsíčně, tedy o ${kc(-volne)} víc.</p>`
          : !polozky.length
            ? `<p>Po nutných úpravách zbývá ${kc(volne)} měsíčně, což na další krok navýšení nestačí.</p>`
            : `<ul class="ledger">${polozky
                .map(
                  (p) =>
                    `<li><span>${esc(p.osoba)}: ${esc(p.riziko)} – navýšit o dalších ${kc(p.navyseni, p.jednotka)} na ${kc(p.vysledne, p.jednotka)}</span><span class="amount">${p.mesicne === 0 ? V_CENE : `+${kc(p.mesicne)} měsíčně`}</span></li>`,
                )
                .join("")}</ul>
               <p class="total"><span>Pojistné po všech úpravách</span><span class="amount">${kc(poUpravach + vycerpano)} měsíčně</span></p>`;
    };
    vstup.addEventListener("input", prekresli);
    prekresli();
  }
}

/** Pruh: výplň je dnešní krytí, čárka minimum, pravý konec optimum. Čísla jsou hned vedle v textu. */
function meridlo(n: Report["nalezy"][number]): string {
  const max = Math.max(n.optimum, n.ma);
  if (max <= 0) return "";
  const pct = (x: number) => `${Math.min(100, Math.max(0, (x / max) * 100)).toFixed(1)}%`;
  const popis = `Máte ${kc(n.ma, n.jednotka)}, minimum je ${kc(n.minimum, n.jednotka)}, optimum ${kc(n.optimum, n.jednotka)}`;
  return `<div class="meter" role="img" aria-label="${esc(popis)}" title="${esc(popis)}">
    <span class="fill ${n.stav}" style="width:${pct(n.ma)}"></span>
    ${n.minimum > 0 && n.minimum < max ? `<span class="tick" style="left:${pct(n.minimum)}"></span>` : ""}
  </div>`;
}

function podminkyHtml(): string {
  const zaznam = contract && najdiProdukt(contract, DATABAZE);
  if (!contract) return "";
  if (!zaznam) {
    return `<h3>Pojistné podmínky</h3><p class="hint">Podmínky tohoto produktu zatím v databázi nemáme, výluky a omezení proto report neukazuje.</p>`;
  }
  const p = podminkyProSmlouvu(contract, zaznam);
  return `<h3>Co říkají pojistné podmínky</h3>
    <p class="hint">${esc(p.produkt)}, verze ${esc(p.verze)}. Ověřte, že vaše smlouva odkazuje na stejnou verzi.</p>
    ${p.poznamky
      .map(
        (n) => `<div class="clause"><strong>${esc(n.nadpis)}</strong>
          ${n.dobre.length ? `<ul>${n.dobre.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
          ${n.pozor.length ? `<p class="caution">Na co si dát pozor</p><ul>${n.pozor.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
        </div>`,
      )
      .join("")}`;
}

krokNahrani();
