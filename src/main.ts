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
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Krok 1: nahrání
function krokNahrani() {
  $("krok-nahrani").innerHTML = `
    <h2>1. Nahrajte smlouvu</h2>
    <input type="file" id="soubor" accept="application/pdf" />
    <p class="hint">PDF vygenerované pojišťovnou. Naskenované smlouvy tato verze nepřečte.</p>
    <div class="actions"><button class="secondary" id="demo">Vyzkoušet na ukázkové smlouvě</button></div>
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
    <h2>2. Zkontrolujte, co se odešle</h2>
    <p>Z textu smlouvy jsme odstranili osobní údaje. K rozpoznání se odešle jen text níže. Pokud v něm vidíte něco, co odeslat nechcete, smažte to.</p>
    <div class="chips">${chips}</div>
    <textarea id="nahled" spellcheck="false">${esc(text)}</textarea>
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
      <h3>${esc(o.oznaceni)} · ${o.role === "dite" ? "dítě" : "dospělý"}${o.vek !== null ? `, ${o.vek} let` : ""}</h3>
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
    <h2>3. Zkontrolujte rozpoznané údaje</h2>
    <p>${esc(c.pojistovna ?? "Pojišťovna neuvedena")} · ${esc(c.produkt ?? "produkt neuveden")}${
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
    <h2>4. Vaše situace</h2>
    <p class="hint">Tyto údaje zůstávají ve vašem prohlížeči a nikam se neodesílají.</p>
    ${dospeli
      .map((o, i) => {
        const p = predvyplneno?.dospeli[i];
        return `<h3>${esc(o.oznaceni)}</h3><div class="grid">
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
    <h3>Domácnost</h3>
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
      .map((k) => `<li>${esc(k.text)} <span class="numbers">(${k.mesicne === 0 ? V_CENE : zmena(k.mesicne)})</span></li>`)
      .join("");
  const povinne = krokyHtml("navysit") + krokyHtml("zrusit");

  const poUpravach = s.novePojistne;
  const lzeRozdelit = poUpravach !== null && rozdelRozpocet(report.nalezy, 1e9).polozky.length > 0;
  const vychoziRozpocet = Math.max(contract?.pojistneMesicne ?? 0, poUpravach ?? 0);

  $("krok-report").innerHTML = `
    <h2>5. Výsledek</h2>
    <div class="summary ${s.verdikt}">
      <p class="verdict">${esc(s.veta)}</p>
      <div class="chips">
        <span class="badge ok">V pořádku: ${pocet("ok")}</span>
        <span class="badge hrana">Na hraně: ${pocet("hrana")}</span>
        <span class="badge nedostatecne">Nedostatečné: ${pocet("nedostatecne")}</span>
      </div>
    </div>
    ${
      s.problemy.length
        ? `<h3>${s.problemy.length === 1 ? "Hlavní problém" : "Hlavní problémy"}</h3>
           <ol class="problems">${s.problemy
             .map((p) => `<li><strong>${esc(p.nadpis)}</strong><br />${esc(p.text)}</li>`)
             .join("")}</ol>`
        : ""
    }
    ${
      povinne
        ? `<h3>Navrhované úpravy</h3>
           <ul>${povinne}</ul>
           ${
             s.bilance !== null
               ? `<p><strong>Dopad na pojistné: ${zmena(s.bilance)}</strong>${
                   s.novePojistne !== null && contract?.pojistneMesicne
                     ? ` (z ${kc(contract.pojistneMesicne)} na zhruba ${kc(s.novePojistne)})`
                     : ""
                 }.</p>`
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
          ? `<h3>Ke zvážení</h3><p class="hint">Tyto úpravy nejsou nezbytné. Přiblížily by krytí plné náhradě příjmu; kolik přidat, záleží na rozpočtu.</p><ul>${krokyHtml("zvazit")}</ul>`
          : ""
    }
    <h2 class="detail">Podrobné hodnocení</h2>
    ${osoby
      .map(
        (o) => `<h3>${esc(o)}</h3>${report.nalezy
          .filter((n) => n.osoba === o)
          .map(
            (n) => `<div class="finding">
              <div class="finding-head"><strong>${esc(n.riziko)}</strong><span class="badge ${n.stav}">${POPISKY[n.stav]}</span></div>
              <p class="numbers">Máte ${kc(n.ma, n.jednotka)} · minimum ${kc(n.minimum, n.jednotka)} · optimum ${kc(n.optimum, n.jednotka)}</p>
              <p>${esc(n.text)}</p>
              ${
                n.stav === "nedostatecne"
                  ? `<p class="numbers">K minimu chybí ${kc(n.minimum - n.ma, n.jednotka)}${
                      n.cenaDoplneni === 0 ? `, doplní ho navýšení jiného stupně` : n.cenaDoplneni !== null ? `, doplnění vyjde zhruba na ${kc(n.cenaDoplneni)} měsíčně` : ""
                    }.</p>`
                  : ""
              }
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
           <ul>${report.uspory.map((u) => `<li>${esc(u.osoba)}: ${esc(u.nazev)} (${kc(u.pojistne)} měsíčně)</li>`).join("")}</ul>`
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
            : `<ul>${polozky
                .map(
                  (p) =>
                    `<li>${esc(p.osoba)}: ${esc(p.riziko)} – navýšit o dalších ${kc(p.navyseni, p.jednotka)} na ${kc(p.vysledne, p.jednotka)} <span class="numbers">(${p.mesicne === 0 ? V_CENE : `+${kc(p.mesicne)} měsíčně`})</span></li>`,
                )
                .join("")}</ul>
               <p><strong>Pojistné po všech úpravách: zhruba ${kc(poUpravach + vycerpano)} měsíčně.</strong></p>`;
    };
    vstup.addEventListener("input", prekresli);
    prekresli();
  }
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
        (n) => `<div class="finding"><strong>${esc(n.nadpis)}</strong>
          ${n.dobre.length ? `<ul>${n.dobre.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
          ${n.pozor.length ? `<p class="numbers">Na co si dát pozor:</p><ul>${n.pozor.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
        </div>`,
      )
      .join("")}`;
}

krokNahrani();
