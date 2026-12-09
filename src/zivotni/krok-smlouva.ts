import { $, cislo, esc, ikona, kc, stahni, t, tisice } from "../jadro/dom";
import { TYPY_UDAJU, type TypUdaje } from "../jadro/uniky";
import { kdoJe } from "./kroky-spolecne";
import { type Polozka, prehledOsoby, type Skupina, spolecnaDoba } from "./prehled";
import { aktualniCastka, type Contract, type Coverage, neobvykleCastky } from "./schema";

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

/** Proč smlouvu nejde hodnotit; null, když je co hodnotit. */
export function neniCoHodnotit(c: Contract): string | null {
  const dospeli = c.osoby.filter((o) => o.role === "dospely");
  if (!c.osoby.some((o) => o.pojisteni.length))
    return "AI ve smlouvě nenašla žádné pojištění. Nejspíš nejde o smlouvu životního pojištění, nebo se text nepřečetl správně.";
  if (!dospeli.some((o) => o.pojisteni.length))
    return "AI ve smlouvě nenašla žádného dospělého pojištěného s pojištěním. Hodnotíme krytí dospělých, tady není co porovnat.";
  return null;
}

/** Datum konce pojištění česky, když už uplynulo; jinak null. */
export function skoncilo(c: Contract, dnes = new Date()): string | null {
  const m = c.konecPojisteni?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m || new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59) >= dnes) return null;
  return `${+m[3]}. ${+m[2]}. ${m[1]}`;
}

export function krokSmlouva(kam: HTMLElement, c: Contract, udaje: TypUdaje[], pokracovat: () => void, jinaSmlouva: () => void) {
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
    const prazdna = neniCoHodnotit(c);
    const konec = skoncilo(c);
    const neobvykle = neobvykleCastky(c);
    const maDite = c.osoby.some((o) => o.role === "dite");
    const meta = [c.pojistovna, c.produkt].filter(Boolean).join(" · ");
    kam.innerHTML = `
      <section class="step two-col">
        <div class="step-left">
          <div class="header-copy">
            <h1>Co AI přečetla ze smlouvy</h1>
            <p class="lead">Porovnejte částky se smlouvou a případné chyby opravte. Pak pokračujte.</p>
          </div>
          ${
            meta || c.pojistneMesicne
              ? `<p class="contract-meta">${meta ? `<b>${t(meta)}</b>` : ""}${c.pojistneMesicne ? `Celkové pojistné ${kc(c.pojistneMesicne)} měsíčně` : ""}</p>`
              : ""
          }
          ${
            neobvykle.length
              ? `<p class="leak-note" role="alert">${ikona("circle-alert", 18)}<span>${t(
                  `Neobvyklá částka nebo pojistné: ${neobvykle.join(", ")}. Porovnejte se smlouvou a případně opravte.`,
                )}</span></p>`
              : ""
          }
          ${prazdna ? `<p class="leak-note" role="alert">${ikona("circle-alert", 18)}<span>${t(prazdna)}</span></p>` : ""}
          ${
            konec && !prazdna
              ? `<p class="leak-note" role="status">${ikona("circle-alert", 18)}<span>${t(
                  `Podle smlouvy pojištění skončilo ${konec}. Hodnocení ukáže, jak by krytí vypadalo, kdyby smlouva platila. Pokud datum nesedí, pokračujte.`,
                )}</span></p>`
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
              : `<p class="note">${udaje.length ? "" : "AI viděla jen parametry smlouvy, tedy pojištění, částky a doby."}${
                  maDite ? " U dětí hodnotíme jen závažná onemocnění a trvalé následky úrazu." : ""
                }</p>`
          }
          <div class="step-actions-col">
            ${
              prazdna
                ? `<button type="button" class="btn primary full" id="jina">Nahrát jinou smlouvu${ikona("rotate-ccw")}</button>`
                : `<button type="button" class="btn primary full" id="pokracovat">Údaje sedí, pokračovat${ikona("arrow-right")}</button>`
            }
            <button type="button" class="btn secondary full" id="opravit">${upravy ? `Hotovo${ikona("check")}` : `Opravit údaj${ikona("pencil")}`}</button>
            ${import.meta.env.DEV ? `<button type="button" class="dev-link" id="stahnout-json">Stáhnout jako JSON</button>` : ""}
          </div>
        </div>
        ${seznam()}
      </section>`;

    document.getElementById("pokracovat")?.addEventListener("click", pokracovat);
    document.getElementById("jina")?.addEventListener("click", jinaSmlouva);
    $("opravit").addEventListener("click", () => {
      upravy = !upravy;
      vykresli();
      if (upravy) kam.querySelector<HTMLInputElement>("input[data-pole]")?.focus();
    });
    document.getElementById("stahnout-json")?.addEventListener("click", () => stahni("smlouva.json", JSON.stringify(c, null, 2)));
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
