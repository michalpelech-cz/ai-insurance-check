import { $, ikona, t } from "../jadro/dom";
import { zaznamenej } from "../jadro/mereni";
import { ohlasChovani, ohlasHtml } from "../jadro/ohlas";
import type { Finding, Report } from "./evaluate";
import { DATABAZE, NAHRANE, nahraniPodminek, podminkyHtml } from "./podminky-panel";
import { najdiProdukt, podminkyProSmlouvu } from "./produkty";
import { stahniReport } from "./report-stazeni";
import { BEZ_MEZER, POPISKY, POZNAMKA_K_CENE, popisNalezu, UPOZORNENI, UPOZORNENI_NADPIS } from "./report-texty";
import type { Contract } from "./schema";
import { type PolozkaShrnuti, sloupceShrnuti, souhrn } from "./souhrn";

const TRIDA = { ok: "ok", hrana: "edge", nedostatecne: "bad", info: "" };

/** Rozbalovací řádek s předpoklady výpočtu; výchozí stav je zavřený. */
const jakJsmePocitali = (polozky: string[]) =>
  `<details class="method">
    <summary>${ikona("chevron-down", 16, "closed")}${ikona("chevron-up", 16, "opened")}<b>Jak jsme počítali</b><span class="teaser">státní dávky, naše pravidla, přepočet výpadku příjmu, zdroje</span></summary>
    <ul style="--radku: ${Math.ceil(polozky.length / 2)}">${polozky.map((p) => `<li>${t(p)}</li>`).join("")}</ul>
    <p class="method-src">Odkud čísla bereme a která pravidla jsou naše: <a href="/zdroje.html" target="_blank" rel="noopener">Zdroje a metodika</a></p>
  </details>`;

function nalezHtml(n: Finding): string {
  const podil = (x: number) => (n.optimum > 0 ? Math.min(100, (x / n.optimum) * 100).toFixed(2) : "0");
  const { vpravo, doplneni, mate } = popisNalezu(n);
  return `<div class="result ${TRIDA[n.stav]}">
    <div class="result-copy">
      <div class="title-row"><h4>${t(n.riziko)}</h4><span class="badge ${TRIDA[n.stav]}">${POPISKY[n.stav]}</span></div>
      <p>${t(n.text)}${doplneni}</p>
      ${n.vyhrada ? `<p class="caveat">${ikona("triangle-alert", 13)}<span>${t(n.vyhrada)}</span></p>` : ""}
    </div>
    <div class="bar-col">
      <div class="bar"><i class="have" style="width: ${podil(n.ma)}%"></i>${
        n.minimum > 0 && n.optimum > 0 ? `<i class="min" style="left: ${podil(n.minimum)}%"></i>` : ""
      }</div>
      <div class="bar-nums"><b>${mate}</b><span>${vpravo}</span></div>
    </div>
  </div>`;
}

export function krokVysledek(kam: HTMLElement, c: Contract, report: Report, dalsi: () => void) {
  const pocet = (s: string) => report.nalezy.filter((n) => n.stav === s).length;
  const osoby = [...new Set(report.nalezy.map((n) => n.osoba))];
  const s = souhrn(report);
  const { podMinimem, malyUzitek } = sloupceShrnuti(report);
  /** Sloupec shrnutí; nad tři položky se zbytek schová pod „Zobrazit další“. Prázdný sloupec se nezobrazuje. */
  const sloupec = ([trida, nadpis, pod, polozky]: [string, string, string, PolozkaShrnuti[]]) =>
    `<div class="sum-col ${trida}">
      <h3>${nadpis}<b>${polozky.length}</b>${pod ? `<span>${pod}</span>` : ""}</h3>
      <ul class="findings">${polozky
        .map((x, i) => `<li${i >= 3 ? " hidden" : ""}><span class="f-text">${t(x.text)}</span><span class="f-person">${t(x.osoby)}</span></li>`)
        .join("")}</ul>
      ${polozky.length > 3 ? `<button type="button" class="sum-more">Zobrazit další (${polozky.length - 3})</button>` : ""}
    </div>`;
  const sloupce = (
    [
      ["bad", "Pod minimem", "", podMinimem],
      ["low", "S malým užitkem", "podle našich pravidel", malyUzitek],
    ] as [string, string, string, PolozkaShrnuti[]][]
  ).filter((x) => x[3].length);

  kam.innerHTML = `
    <section class="step">
      <div class="header-copy"><h1>Jak je na tom vaše smlouva</h1></div>
      <div class="verdict-row">
        <div class="verdict-card">
          <h2>${t(s.veta)}</h2>
          <div class="counts">
            <div class="ok"><b>${pocet("ok")}</b>V pořádku</div>
            <div class="edge"><b>${pocet("hrana")}</b>Na hraně</div>
            <div class="bad"><b>${pocet("nedostatecne")}</b>Pod minimem</div>
          </div>
        </div>
        <div class="fix-card">
          <h2 class="fix-eyebrow">Shrnutí</h2>
          ${sloupce.length ? `<div class="sum-cols">${sloupce.map(sloupec).join("")}</div>` : `<p class="findings-empty">${t(BEZ_MEZER)}</p>`}
          ${report.varovani.map((v) => `<p class="caveat">${ikona("triangle-alert", 13)}<span>${t(v)}</span></p>`).join("")}
          ${sloupce.length ? `<p class="findings-note">${POZNAMKA_K_CENE}</p>` : ""}
        </div>
      </div>
      <div class="advice">
        <span class="advice-icon">${ikona("info", 18)}</span>
        <div><h2>${t(UPOZORNENI_NADPIS)}</h2><p>${t(UPOZORNENI)}</p></div>
      </div>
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
      ${podminkyHtml(c)}
      ${jakJsmePocitali(report.predpoklady)}
      <div class="step-actions">
        <span>Smlouva a odpovědi se smažou po zavření okna.</span>
        <button type="button" class="btn secondary" id="dalsi">Zkontrolovat další smlouvu${ikona("rotate-ccw")}</button>
        <button type="button" class="btn primary" id="pdf">Stáhnout výsledek (PDF)${ikona("download")}</button>
      </div>
      <p class="form-error pdf-error" id="chyba-pdf" role="alert"></p>
      ${ohlasHtml()}
    </section>`;

  $("dalsi").addEventListener("click", dalsi);
  kam.querySelectorAll<HTMLButtonElement>(".sum-more").forEach((b) =>
    b.addEventListener("click", () => {
      b.previousElementSibling!.querySelectorAll("li[hidden]").forEach((li) => li.removeAttribute("hidden"));
      b.remove();
    }),
  );
  nahraniPodminek(c);
  ohlasChovani();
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
}
