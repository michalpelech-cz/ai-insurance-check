import { $ } from "./jadro/dom";
import { novaKontrola, type Udalost, zaznamenej } from "./jadro/mereni";
import { krokNahled } from "./jadro/nahled";
import { redact } from "./jadro/redact";
import { TYPY_UDAJU, type TypUdaje } from "./jadro/uniky";
import { DEMO_CONTRACT, DEMO_PROFILE, ukazkovyText } from "./zivotni/demo";
import { evaluate, type Profile, type Report } from "./zivotni/evaluate";
import { krokDotaznik } from "./zivotni/krok-dotaznik";
import { krokSmlouva, neniCoHodnotit } from "./zivotni/krok-smlouva";
import { krokVysledek } from "./zivotni/krok-vysledek";
import { type DruhDokumentu, druhDokumentu, podezrelePokyny } from "./zivotni/rozpoznani";
import { type Contract, ContractSchema } from "./zivotni/schema";
import { zaznamStatistiky } from "./zivotni/statistika";

/**
 * Celý průběh kontroly žije jen v paměti této stránky. Nic se neukládá do
 * localStorage, cookies ani jinam; zavřením nebo obnovením okna vše zmizí.
 * Na server jde kromě anonymního textu smlouvy jen hrubý souhrn pro
 * statistiky, a to pouze když ho uživatel v kroku 4 nechá zapnutý.
 */
interface Stav {
  /** Anonymizovaný text, přesně jak se odešle. */
  text: string | null;
  /** Text, ze kterého vznikla přečtená smlouva; stejný text se podruhé neposílá. */
  precteny: string | null;
  contract: Contract | null;
  profil: Profile | null;
  report: Report | null;
  /** Odeslat anonymní souhrn do statistik? Zapnuto, dokud to uživatel v kroku 4 nevypne. */
  prispet: boolean;
  /** Typy osobních údajů, kterých si v odeslaném textu všimla AI. */
  udaje: TypUdaje[];
  /** Souhrn se za jednu smlouvu posílá nejvýš jednou. */
  odeslano: boolean;
  /** Ukázková smlouva se smyšlenými údaji: nic se neposílá do AI ani do statistik. */
  ukazka: boolean;
}
const prazdny = (): Stav => ({
  text: null,
  precteny: null,
  contract: null,
  profil: null,
  report: null,
  prispet: true,
  odeslano: false,
  udaje: [],
  ukazka: false,
});

let stav = prazdny();
let krok = 1;
let analyzuje = false;
let chybaAnalyzy: string | null = null;

const MAX_VELIKOST = 20 * 1024 * 1024;
/** Co říct, když nahraný dokument není smlouva životního pojištění. */
const JINY_DOKUMENT: Record<Exclude<DruhDokumentu, "smlouva">, string> = {
  podminky: "Tohle vypadá jako pojistné podmínky, ne smlouva. Nahrajte prosím pojistnou smlouvu; podmínky můžete přidat na konci kontroly.",
  jine_pojisteni: "Tohle vypadá jako smlouva jiného pojištění než životního. Zatím umíme zkontrolovat jen životní pojištění.",
  cizi_jazyk: "Tento dokument není v češtině. Zatím umíme číst jen české smlouvy životního pojištění.",
  jiny: "Tento dokument nevypadá jako smlouva životního pojištění. Nahrajte prosím pojistnou smlouvu v PDF.",
};
const KROKY: [string, string][] = [
  ["Nahrání", "Vy"],
  ["Anonymizace", "Aplikace"],
  ["Čtení smlouvy", "AI"],
  ["Vaše situace", "Vy"],
  ["Výsledek", "Aplikace"],
];
const SOUKROMI: Record<number, string> = {
  2: "Zatím nic neodešlo. Smlouva je jen v tomto okně a po zavření nebo obnovení stránky se smaže.",
  3: "Anonymní text jsme poslali AI ke čtení. Samotná smlouva zůstává jen v tomto okně a po zavření se smaže.",
  4: "Odpovědi se do AI neposílají. Do statistik jde jen hrubý anonymní souhrn, který můžete vypnout.",
  5: "Výsledek neukládáme. Než okno zavřete, stáhněte si ho jako PDF.",
};

/** Ukázková smlouva se neposílá do AI ani do statistik; řádek o soukromí to musí říkat pravdivě. */
const SOUKROMI_UKAZKY: Record<number, string> = {
  2: "Ukázková smlouva se smyšlenými údaji. Do AI se neposílá.",
  3: "Ukázka: do AI jsme nic neposlali, přečtení smlouvy je připravené předem.",
  4: "Ukázka: odpovědi jsou předvyplněné a můžete je změnit. Do AI ani do statistik se neposílají.",
  5: "Ukázkový výsledek pro smyšlenou domácnost. Výsledek neukládáme.",
};

/** Nejvyšší krok, na který má uživatel podle stavu nárok. */
function dostupny(): number {
  if (stav.report) return 5;
  if (stav.contract) return neniCoHodnotit(stav.contract) ? 3 : 4;
  if (stav.text) return 2;
  return 1;
}

function jdi(n: number, zapsat = true) {
  krok = Math.min(n, dostupny());
  if (zapsat) history.pushState({ krok }, "", krok === 1 ? "/" : `/kontrola?krok=${krok}`);
  vykresli();
}

function vykresli() {
  const vKontrole = krok > 1;
  $("landing").hidden = vKontrole;
  $("app").hidden = !vKontrole;

  // Kroky kontroly se nemají indexovat, jen homepage.
  let robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (vKontrole && !robots) {
    robots = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex" });
    document.head.append(robots);
  } else if (!vKontrole) robots?.remove();
  if (!vKontrole) return;

  const zobrazeny = analyzuje ? 3 : krok;
  const tecka = (i: number) =>
    i < zobrazeny
      ? `<svg class="ik" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`
      : String(i);
  $("stepper").innerHTML = KROKY.map(([nazev, kdo], idx) => {
    const i = idx + 1;
    const trida = i < zobrazeny ? "done" : i === zobrazeny ? "current" : "";
    return `${idx ? `<li class="line ${i <= zobrazeny ? "done" : ""}" aria-hidden="true"></li>` : ""}
        <li class="${trida}" ${i === zobrazeny ? 'aria-current="step"' : ""}>
          <span class="step-dot">${tecka(i)}</span>
          <span class="step-text"><span class="step-label">${nazev}</span><span class="step-actor">${kdo}</span></span>
        </li>`;
  }).join("");
  let kratky = document.querySelector<HTMLElement>(".step-short");
  if (!kratky) {
    kratky = Object.assign(document.createElement("span"), { className: "step-short" });
    $("stepper").after(kratky);
  }
  kratky.textContent = `Krok ${zobrazeny} z 5 · ${KROKY[zobrazeny - 1][0]}`;
  $("privacy-text").textContent = (stav.ukazka ? SOUKROMI_UKAZKY : SOUKROMI)[zobrazeny];

  const kam = $("krok");
  if (analyzuje) {
    kam.innerHTML = `<section class="step loading" role="status">
      <div class="spinner" aria-hidden="true"></div>
      <h1>AI čte anonymní text smlouvy</h1>
      <p class="lead">Obvykle to trvá půl minuty až minutu. Okno nechte otevřené.</p>
    </section>`;
  } else if (krok === 2) {
    krokNahled(kam, stav.text!, {
      chyba: chybaAnalyzy,
      zmena: (text) => (stav.text = text),
      odeslat: analyzuj,
      ukazka: stav.ukazka,
    });
  } else if (krok === 3) {
    krokSmlouva(kam, stav.contract!, stav.udaje, () => jdi(4), smaz);
  } else if (krok === 4) {
    krokDotaznik(kam, stav.contract!, stav.profil, stav.prispet, (profil, prispet) => {
      stav.profil = profil;
      stav.prispet = prispet;
      stav.report = evaluate(stav.contract!, profil);
      if (prispet && !stav.odeslano && !stav.ukazka) {
        stav.odeslano = true;
        // Bez čekání a bez hlášky: statistiky nesmí kontrolu zdržet ani rozbít.
        fetch("/api/statistika", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(zaznamStatistiky(stav.contract!, profil, stav.report)),
        }).catch(() => {});
      }
      jdi(5);
    });
  } else if (krok === 5) {
    krokVysledek(kam, stav.contract!, stav.report!, smaz);
  }
  const udalost = ({ 2: "nahrani", 3: "prehled", 4: "dotaznik", 5: "vysledek" } as Record<number, Udalost>)[krok];
  // Ukázka se do průchodu kroky nepočítá, aby nezkreslila čísla o skutečných smlouvách.
  if (!analyzuje && udalost && !stav.ukazka) zaznamenej(udalost);
  window.scrollTo(0, 0);
  kam.focus({ preventScroll: true });
}

/** Odešle anonymizovaný text k rozpoznání. Jediné místo, kde něco opouští prohlížeč. */
async function analyzuj() {
  // Návrat o krok zpět a nové odeslání beze změny textu: přečtená smlouva (i s opravami) zůstává.
  if (stav.contract && stav.precteny === stav.text) return jdi(3);
  if (stav.ukazka) {
    // Ukázka se nikam neposílá: přečtená smlouva i odpovědi jsou připravené předem.
    stav.contract = structuredClone(DEMO_CONTRACT);
    stav.profil = structuredClone(DEMO_PROFILE);
    stav.precteny = stav.text;
    return jdi(3);
  }
  analyzuje = true;
  chybaAnalyzy = null;
  zaznamenej("odeslani");
  vykresli();
  try {
    const res = await fetch("/api/extract", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: stav.text }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.chyba ?? "Smlouvu se nepodařilo přečíst. Zkuste to znovu.");
    stav.contract = ContractSchema.parse(data);
    stav.precteny = stav.text;
    stav.udaje = (Array.isArray(data.zbyleUdaje) ? data.zbyleUdaje : []).filter(
      (x: unknown): x is TypUdaje => typeof x === "string" && Object.hasOwn(TYPY_UDAJU, x),
    );
    stav.profil = null;
    stav.report = null;
    analyzuje = false;
    jdi(3);
  } catch (e) {
    analyzuje = false;
    chybaAnalyzy =
      e instanceof TypeError
        ? "Nepodařilo se spojit se službou. Zkontrolujte připojení a zkuste to znovu."
        : e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Odpověď AI se nepodařilo zpracovat. Zkuste to prosím znovu.";
    vykresli();
  }
}

/** Zrušit a smazat: zahodí vše z paměti a vrátí na homepage. */
function smaz() {
  stav = prazdny();
  analyzuje = false;
  chybaAnalyzy = null;
  $<HTMLInputElement>("soubor").value = "";
  $("chyba-nahrani").textContent = "";
  jdi(1);
  window.scrollTo(0, 0);
}

// ---------- Krok 1: nahrání na homepage ----------

/** Zeptá se serveru, jestli z této adresy půjde poslat další smlouvu ke čtení. Když se zeptat nejde, nebrání. */
async function hlaskaLimitu(): Promise<string | null> {
  try {
    const res = await fetch("/api/limit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const { volno, zaMinut } = (await res.json()) as { volno?: boolean; zaMinut?: number };
    if (volno !== false || typeof zaMinut !== "number") return null;
    const hodin = Math.ceil(zaMinut / 60);
    const kdy = zaMinut <= 60 ? `${zaMinut} min` : `${hodin} ${hodin < 5 ? "hodiny" : "hodin"}`;
    return `Z vaší adresy už bylo odesláno tolik smluv, kolik limit dovoluje. Další půjde zkontrolovat přibližně za ${kdy}.`;
  } catch {
    return null;
  }
}

async function nactiSoubor(file: File) {
  const chyba = $("chyba-nahrani");
  const nadpis = $("dz-title");
  chyba.textContent = "";
  const jePdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (!jePdf) {
    zaznamenej(/^image\//.test(file.type) ? "sken" : "jiny_format");
    chyba.textContent = /^image\//.test(file.type)
      ? "Fotky a skeny zatím neumíme přečíst. Nahrajte prosím PDF smlouvy, které vám poslala pojišťovna nebo které si stáhnete z klientského portálu."
      : "Tento formát nepodporujeme. Nahrajte prosím smlouvu v PDF.";
    return;
  }
  if (file.size > MAX_VELIKOST) {
    chyba.textContent = "Soubor je větší než 20 MB.";
    return;
  }
  nadpis.textContent = "Načítám smlouvu…";
  try {
    const limit = await hlaskaLimitu();
    if (limit) {
      chyba.textContent = limit;
      return;
    }
    const { extractText } = await import("./jadro/pdf");
    const text = await extractText(await file.arrayBuffer());
    if (text.replace(/\s/g, "").length < 200) {
      zaznamenej("sken");
      chyba.textContent =
        "V souboru není čitelný text, nejspíš jde o sken. Zkuste PDF, které si stáhnete z klientského portálu pojišťovny nebo které vám poslala e-mailem.";
      return;
    }
    const pokracuj = () => {
      chyba.textContent = "";
      stav = { ...prazdny(), text: redact(text).text };
      chybaAnalyzy = null;
      novaKontrola();
      jdi(2);
    };
    // Text, který se obrací na AI s vlastními pokyny, se ke čtení neposílá vůbec.
    if (podezrelePokyny(text)) {
      zaznamenej("podezrely_text");
      chyba.textContent = "V dokumentu je text, který vypadá jako pokyny pro AI, ne jako smlouva. Takový dokument ke čtení neposíláme.";
      return;
    }
    const druh = druhDokumentu(text);
    if (druh === "smlouva") return pokracuj();
    // Jiný dokument se k rozpoznání neposílá. Odhad se ale může splést, proto jde pokračovat i tak.
    zaznamenej("jiny_dokument");
    chyba.textContent = `${JINY_DOKUMENT[druh]} `;
    const presto = document.createElement("button");
    presto.type = "button";
    presto.className = "dz-anyway";
    presto.textContent = "Je to smlouva životního pojištění, pokračovat";
    presto.addEventListener("click", pokracuj);
    chyba.append(presto);
  } catch (e) {
    chyba.textContent =
      (e as { name?: string } | null)?.name === "PasswordException"
        ? "PDF je chráněné heslem. Uložte si ho bez hesla (například tiskem do PDF) a nahrajte znovu."
        : "Soubor se nepodařilo přečíst. Zkuste jiné PDF.";
  } finally {
    nadpis.textContent = "Nahrajte PDF smlouvy";
  }
}

function nahrani() {
  const zona = $("dropzone");
  const vstup = $<HTMLInputElement>("soubor");
  $("vybrat").addEventListener("click", () => vstup.click());
  vstup.addEventListener("change", () => {
    const file = vstup.files?.[0];
    if (file) void nactiSoubor(file);
  });
  for (const udalost of ["dragenter", "dragover"]) {
    zona.addEventListener(udalost, (e) => {
      e.preventDefault();
      zona.classList.add("over");
    });
  }
  for (const udalost of ["dragleave", "drop"]) {
    zona.addEventListener(udalost, (e) => {
      e.preventDefault();
      zona.classList.remove("over");
    });
  }
  zona.addEventListener("drop", (e) => {
    const file = (e as DragEvent).dataTransfer?.files[0];
    if (file) void nactiSoubor(file);
  });

  const demo = Object.assign(document.createElement("button"), {
    type: "button",
    className: "dz-demo",
    id: "ukazka",
    textContent: "Nemáte smlouvu po ruce? Vyzkoušejte to na ukázkové",
  });
  demo.addEventListener("click", () => {
    $("chyba-nahrani").textContent = "";
    stav = { ...prazdny(), text: redact(ukazkovyText()).text, ukazka: true };
    chybaAnalyzy = null;
    novaKontrola();
    zaznamenej("ukazka");
    jdi(2);
  });
  $("chyba-nahrani").before(demo);
}

// ---------- Odchod ze stránky ----------

function odchod() {
  const dialog = $<HTMLDialogElement>("odchod");
  const zeptej = () => dialog.showModal();
  $("zrusit").addEventListener("click", zeptej);
  $("domu").addEventListener("click", (e) => {
    e.preventDefault();
    zeptej();
  });
  $("zustat").addEventListener("click", () => dialog.close());
  $("odejit").addEventListener("click", () => {
    dialog.close();
    smaz();
  });

  // Zavření nebo obnovení stránky: systémová hláška prohlížeče.
  window.addEventListener("beforeunload", (e) => {
    if (stav.text) e.preventDefault();
  });

  // Tlačítko Zpět vrací o krok; návrat na homepage se nejdřív zeptá.
  window.addEventListener("popstate", (e) => {
    const cil = (e.state as { krok?: number } | null)?.krok ?? 1;
    if (cil === 1 && stav.text) {
      history.pushState({ krok }, "", `/kontrola?krok=${krok}`);
      zeptej();
      return;
    }
    jdi(cil, false);
  });
}

// Adresa kroku bez rozdělané kontroly (obnovení stránky, odkaz) vede na homepage.
if (location.pathname !== "/") history.replaceState({ krok: 1 }, "", "/");
else history.replaceState({ krok: 1 }, "", location.href);

nahrani();
odchod();
zaznamenej("uvod");
