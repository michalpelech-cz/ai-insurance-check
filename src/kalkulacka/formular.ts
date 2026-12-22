/** Obsluha formuláře kalkulačky dodanění. Hodnoty zůstávají ve stránce: nic se neposílá ani neměří. */
import { koruny, LIMIT_ODPOCTU_ROCNE, LIMIT_PRISPEVKU_ROCNE, mesiceMezi, type Situace, spocitej, type Uzavreni, type Vstup, type Vysledek } from "./dodaneni";

const VYJIMKY: Record<Exclude<Situace, "vypoved">, string> = {
  prevod:
    "Při převodu celého odkupného přímo na jinou daňově podporovanou smlouvu životního pojištění se nedodaňuje. Při převodu jen části odkupného nebo na jiný produkt (například DIP) výjimka platit nemusí, ověřte si to předem.",
  invalidita3: "Při invaliditě třetího stupně se daňová podpora nevrací.",
  smrt: "Při smrti poplatníka, který smlouvu sjednal, se daňová podpora nevrací. Tato volba je jen informativní.",
};

const PRIZNANI = {
  vzdy: "Daňové přiznání podáváte vždy, protože dodaňujete příspěvky zaměstnavatele (§ 38g odst. 5). Zrušení oznamte zaměstnavateli do konce kalendářního měsíce, ve kterém nastalo (§ 15b odst. 3).",
  "nad-limit":
    "Jste-li zaměstnanec, vzniká povinnost podat daňové přiznání, protože dodaňovaná částka přesahuje 20 000 Kč (§ 38g odst. 2). Do limitu se počítají i vaše další příjmy podle § 7 až § 10.",
  "samostatne-ne":
    "Samotné dodanění povinnost podat daňové přiznání nezakládá, protože částka nepřesahuje 20 000 Kč (§ 38g odst. 2). Pozor na další příjmy podle § 7 až § 10, do limitu se počítají také.",
};

const POZNAMKY = [
  "Za rok zrušení už si pojistné na tuto smlouvu neodečtete (§ 15b odst. 6).",
  "Kalkulačka počítá jednou sazbou. Sazbou 23 % se daní jen část základu daně nad 36násobkem průměrné mzdy.",
  "Částečný výběr nebo změna smlouvy, která poruší podmínky daňové podpory, se posuzuje stejně jako zrušení.",
];

/** Číslo z pole, kam lidé píší i mezery a „Kč“. Prázdné pole je null, nesmysl NaN. */
function cislo(text: string): number | null {
  const cisty = text.replace(/[\s\u00a0]|Kč/gi, "").replace(",", ".");
  if (cisty === "") return null;
  return /^\d+(\.\d+)?$/.test(cisty) ? Number(cisty) : Number.NaN;
}

function prvek<K extends keyof HTMLElementTagNameMap>(znacka: K, trida: string, text?: string): HTMLElementTagNameMap[K] {
  const p = document.createElement(znacka);
  p.className = trida;
  if (text !== undefined) p.textContent = text;
  return p;
}

function vykresli(cil: HTMLElement, v: Vstup, r: Vysledek) {
  cil.replaceChildren();
  cil.dataset.stav = r.dodanuje ? "dodanuje" : "netyka";
  cil.append(prvek("p", "kd-status", r.dodanuje ? "Pravděpodobně vzniká povinnost dodanit" : "Dodanění se vás pravděpodobně netýká"));

  if (!r.dodanuje) {
    const duvod =
      r.duvod === "vyjimka" && v.situace !== "vypoved"
        ? VYJIMKY[v.situace]
        : r.duvod === "podminky-splneny"
          ? `Smlouva trvala alespoň ${r.limit} měsíců a ke zrušení dochází nejdříve v roce, kdy dosáhnete 60 let. Podle zadaných údajů jsou obě podmínky splněné.`
          : "Pokud jste odpočty neuplatňovali a zaměstnavatel nepřispíval, není co dodaňovat.";
    cil.append(prvek("p", "kd-text", duvod));
  } else {
    const chybi = [
      v.mesice < r.limit ? `smlouva trvala ${v.mesice} z požadovaných ${r.limit} měsíců` : "",
      v.vek < 60 ? "v roce zrušení vám ještě nebude 60 let" : "",
    ].filter(Boolean);
    cil.append(prvek("p", "kd-text", `Podmínky nejsou splněné: ${chybi.join(" a ")}.`));

    const rozpad = prvek("dl", "kd-breakdown");
    const radky: [string, number][] = [
      ["Příjem podle § 10 (vlastní odpočty)", r.p10],
      ["Příjem podle § 6 (příspěvky zaměstnavatele)", r.p6],
      [`Orientační daň (${Math.round(v.sazba * 100)} %)`, r.dan],
    ];
    for (const [nazev, castka] of radky) {
      const radek = prvek("div", "kd-line");
      radek.append(prvek("dt", "", nazev), prvek("dd", "", koruny(castka)));
      rozpad.append(radek);
    }
    cil.append(rozpad);
    if (r.priznani) cil.append(prvek("p", "kd-text", PRIZNANI[r.priznani]));

    const poznamky = prvek("ul", "kd-notes");
    const upozorneni = [
      v.odpocty > 10 * LIMIT_ODPOCTU_ROCNE
        ? `Zadané odpočty jsou vyšší než desetinásobek ročního limitu ${koruny(LIMIT_ODPOCTU_ROCNE)}. Zkontrolujte částku.`
        : "",
      v.prispevky > 11 * LIMIT_PRISPEVKU_ROCNE
        ? `Zadané příspěvky jsou vyšší než jedenáctinásobek ročního limitu osvobození ${koruny(LIMIT_PRISPEVKU_ROCNE)}. Zkontrolujte částku.`
        : "",
    ].filter(Boolean);
    for (const text of [...upozorneni, ...POZNAMKY]) poznamky.append(prvek("li", "", text));
    cil.append(poznamky);
  }

  const odkaz = prvek("a", "kd-cta", "Zkontrolujte svou smlouvu");
  odkaz.href = "/#nahrat";
  cil.append(odkaz);
  cil.hidden = false;
}

export function zapniKalkulacku(koren: HTMLElement) {
  const formular = koren.querySelector<HTMLFormElement>(".kd-form");
  const vysledek = koren.querySelector<HTMLElement>(".kd-result");
  const chyba = koren.querySelector<HTMLElement>(".kd-error");
  if (!formular || !vysledek || !chyba) return;
  const pole = (jmeno: string) => formular.elements.namedItem(jmeno) as HTMLInputElement;
  const volba = (jmeno: string) => (formular.elements.namedItem(jmeno) as RadioNodeList).value;

  // Pole s částkou je vidět jen po odpovědi „Ano“.
  const ukazCastky = () => {
    for (const blok of formular.querySelectorAll<HTMLElement>(".kd-amount")) blok.hidden = volba(blok.dataset.pro ?? "") !== "ano";
  };
  formular.addEventListener("change", ukazCastky);
  ukazCastky();

  // Pomůcky: měsíce z dat a součet odpočtů z ročního odpočtu.
  const zDat = () => {
    const mesice = mesiceMezi(pole("vznik").value, pole("zruseni").value);
    if (mesice !== null) pole("mesice").value = String(Math.min(mesice, 600));
  };
  pole("vznik").addEventListener("change", zDat);
  pole("zruseni").addEventListener("change", zDat);
  const zRocniho = () => {
    const rocne = cislo(pole("rocne").value);
    const let_ = Number(pole("let").value);
    if (rocne !== null && !Number.isNaN(rocne) && let_ >= 1) pole("odpocty").value = String(Math.round(rocne * Math.min(let_, 10)));
  };
  pole("rocne").addEventListener("input", zRocniho);
  pole("let").addEventListener("input", zRocniho);

  formular.addEventListener("submit", (udalost) => {
    udalost.preventDefault();
    const hlas = (text: string) => {
      chyba.textContent = text;
      chyba.hidden = false;
      vysledek.hidden = true;
    };
    const uzavreni = volba("uzavreni");
    if (uzavreni !== "do2023" && uzavreni !== "od2024") return hlas("Vyberte, kdy byla smlouva uzavřena.");
    const situace = volba("situace") as Situace;
    const mesice = cislo(pole("mesice").value);
    const vek = cislo(pole("vek").value);
    // U výjimek na době ani věku nezáleží, proto se vyžadují jen u výpovědi.
    if (situace === "vypoved") {
      if (mesice === null || !Number.isInteger(mesice) || mesice < 0 || mesice > 600) return hlas("Zadejte dobu trvání smlouvy v měsících, od 0 do 600.");
      if (vek === null || !Number.isInteger(vek) || vek < 18 || vek > 100) return hlas("Zadejte věk v roce zrušení, od 18 do 100 let.");
    }
    const castka = (jmenoVolby: string, jmenoPole: string, nazev: string): number | null => {
      if (volba(jmenoVolby) !== "ano") return 0;
      const hodnota = cislo(pole(jmenoPole).value);
      if (hodnota === null || Number.isNaN(hodnota)) {
        hlas(`Zadejte ${nazev} v korunách, nebo zvolte „Ne“.`);
        return null;
      }
      return hodnota;
    };
    const odpocty = castka("maOdpocty", "odpocty", "součet odpočtů");
    if (odpocty === null) return;
    const prispevky = castka("maPrispevky", "prispevky", "součet příspěvků zaměstnavatele");
    if (prispevky === null) return;

    chyba.hidden = true;
    const vstup: Vstup = {
      uzavreni: uzavreni as Uzavreni,
      mesice: mesice ?? 0,
      vek: vek ?? 0,
      situace,
      odpocty,
      prispevky,
      sazba: volba("sazba") === "23" ? 0.23 : 0.15,
    };
    vykresli(vysledek, vstup, spocitej(vstup));
  });
}
