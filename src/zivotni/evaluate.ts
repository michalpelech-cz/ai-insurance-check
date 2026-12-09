import { PARAMS } from "./params";
import { aktualniCastka, type Contract, type Coverage, type Person, uplynuleRoky } from "./schema";

export type StatusPrijmu = "zamestnanec" | "osvc" | "rodicovska" | "bez_prijmu";

export interface AdultProfile {
  /** Čistý měsíční příjem; u rodičovské očekávaný příjem po návratu do práce. */
  prijem: number;
  status: StatusPrijmu;
  /** Jen OSVČ: platí si dobrovolné nemocenské pojištění. */
  nemocenske: boolean;
  /** Jen OSVČ: měsíční vyměřovací základ pro důchodové pojištění, pokud ho zná. */
  vymerovaciZaklad: number | null;
}

export interface Profile {
  /** Ve stejném pořadí jako dospělí ve smlouvě. */
  dospeli: AdultProfile[];
  /** Měsíční výdaje domácnosti včetně splátek. */
  vydaje: number;
  /** Měsíční splátky úvěrů. */
  splatky: number;
  /** Zbývající dluhy celkem. */
  dluhy: number;
  /** Rychle dostupné rezervy a investice. */
  rezervy: number;
  /** Věk nejmladšího dítěte; null bez dětí. */
  vekNejmladsihoDitete: number | null;
}

export type Stav = "ok" | "hrana" | "nedostatecne" | "info";

export interface Finding {
  osoba: string;
  riziko: string;
  stav: Stav;
  ma: number;
  minimum: number;
  optimum: number;
  jednotka: "Kč" | "Kč/den";
  text: string;
  /** Jen invalidita: chybějící částku do minima doplní navýšení nižšího stupně stejným připojištěním. */
  doplniJinyStupen?: boolean;
  /** Výhrada k tomuto riziku, například že částka každý rok klesá. */
  vyhrada?: string;
}

export interface Report {
  nalezy: Finding[];
  uspory: { osoba: string; nazev: string; pojistne: number }[];
  varovani: string[];
  predpoklady: string[];
}

const zaokrouhli = (x: number, na = 100_000) => Math.round(Math.max(0, x) / na) * na;

/** Současná hodnota měsíční částky vyplácené po daný počet let. */
export function kapitalizace(mesicne: number, let_: number): number {
  if (mesicne <= 0 || let_ <= 0) return 0;
  const r = PARAMS.realnyVynos;
  return mesicne * 12 * ((1 - (1 + r) ** -let_) / r);
}

function redukovanyZaklad(ovz: number): number {
  const p = PARAMS;
  const pasmo1 = Math.min(ovz, p.redukcniHranice1) * p.zapocetDoHranice1;
  const pasmo2 = Math.max(0, Math.min(ovz, p.redukcniHranice2) - p.redukcniHranice1) * p.zapocetMeziHranicemi;
  return pasmo1 + pasmo2;
}

/** Hrubá měsíční mzda, které odpovídá daná čistá: pojistné zaměstnance, daň a základní sleva na poplatníka, bez dalších slev. */
export function hrubaMzda(cista: number): number {
  const p = PARAMS;
  const poPojistnem = 1 - p.pojistneZamestnance;
  // U nízkých mezd sleva pokryje celou daň a z hrubé se strhne jen pojistné.
  const bezDane = cista / poPojistnem;
  if (bezDane * p.dan <= p.slevaNaPoplatnika) return Math.max(0, bezDane);
  const cistaNaHranici = p.hraniceVyssiDane * (poPojistnem - p.dan) + p.slevaNaPoplatnika;
  if (cista <= cistaNaHranici) return (cista - p.slevaNaPoplatnika) / (poPojistnem - p.dan);
  return p.hraniceVyssiDane + (cista - cistaNaHranici) / (poPojistnem - p.danVyssi);
}

/** Odhad osobního vyměřovacího základu z údajů v dotazníku. */
export function odhadVymerovacihoZakladu(a: AdultProfile): number {
  if (a.status === "osvc") return a.vymerovaciZaklad ?? a.prijem * 0.5;
  return hrubaMzda(a.prijem);
}

/** Procentní výměra invalidního důchodu III. stupně (bez základní výměry). */
function procentniVymera3(a: AdultProfile): number {
  const roky = PARAMS.duchodovyVek - PARAMS.zacatekPojisteni;
  return Math.max(PARAMS.minimalniProcentniVymera, redukovanyZaklad(odhadVymerovacihoZakladu(a)) * PARAMS.procentoZaRok * roky);
}

export function invalidniDuchod(a: AdultProfile, stupen: 1 | 2 | 3): number {
  const delitel = stupen === 3 ? 1 : stupen === 2 ? 2 : 3;
  return Math.round(procentniVymera3(a) / delitel + PARAMS.zakladniVymera);
}

/** Vdovský nebo vdovecký důchod; náleží jen manželům a registrovaným partnerům. */
export function vdovskyDuchod(zemrely: AdultProfile): number {
  return Math.round(procentniVymera3(zemrely) * PARAMS.vdovskyPodil + PARAMS.zakladniVymera);
}

/** Sirotčí důchod jednoho dítěte. */
export function sirotciDuchod(zemrely: AdultProfile): number {
  return Math.round(procentniVymera3(zemrely) * PARAMS.sirotciPodil + PARAMS.zakladniVymera);
}

/** Denní nemocenské od 15. dne z měsíčního vyměřovacího základu. */
export function nemocenskeDen(mesicniZaklad: number): number {
  const denni = (mesicniZaklad * 12) / 365;
  let redukovany = 0;
  let od = 0;
  PARAMS.nemocenskeHranice.forEach((hranice, i) => {
    redukovany += Math.max(0, Math.min(denni, hranice) - od) * PARAMS.nemocenskeZapocet[i];
    od = hranice;
  });
  return Math.ceil(Math.ceil(redukovany) * PARAMS.nemocenskeSazba);
}

function stav(ma: number, minimum: number, optimum: number): Stav {
  if (ma < minimum * 0.95) return "nedostatecne";
  if (ma < optimum * 0.8) return "hrana";
  return "ok";
}

const kc = (x: number) => `${Math.round(x).toLocaleString("cs-CZ")} Kč`;

export function evaluate(contract: Contract, profile: Profile, dnes: Date = new Date()): Report {
  /** Součet dnešních částek; klesající pojištění se počítají v aktuální výši. */
  const soucet = (p: Person, f: (c: Coverage) => boolean, prepocet: (castka: number, c: Coverage) => number = (x) => x) =>
    p.pojisteni.filter(f).reduce((s, c) => s + prepocet(aktualniCastka(c, contract.pocatekPojisteni, dnes), c), 0);
  /** Měsíční rentu převede na jednorázovou částku, jako by se vyplácela po daný počet let. */
  const renta = (let_: number) => (castka: number, c: Coverage) => (c.jednotka === "mesicni" ? Math.round(kapitalizace(castka, let_)) : castka);
  const maRentu = (p: Person, f: (c: Coverage) => boolean) => p.pojisteni.some((c) => f(c) && c.jednotka === "mesicni" && c.castka > 0);
  const nalezy: Finding[] = [];
  const varovani: string[] = [];
  const uspory: Report["uspory"] = [];
  const dospeli = contract.osoby.filter((o) => o.role === "dospely");
  const deti = contract.osoby.filter((o) => o.role === "dite");
  const maDeti = profile.vekNejmladsihoDitete !== null || deti.length > 0;
  const vydajeBezSplatek = Math.max(0, profile.vydaje - profile.splatky);
  const mesiceRezerv = profile.vydaje > 0 ? profile.rezervy / profile.vydaje : 0;

  if (contract.typProduktu === "investicni" || contract.typProduktu === "kapitalove") {
    varovani.push(
      "Smlouva obsahuje spořicí nebo investiční složku. Část pojistného nejde na krytí rizik a bývá zatížena poplatky; vyplatí se zkontrolovat roční výpis.",
    );
  }

  const stariSmlouvy = uplynuleRoky(contract.pocatekPojisteni, dnes);
  if (stariSmlouvy >= 5 && contract.pocatekPojisteni) {
    varovani.push(
      `Pojištění začalo v roce ${contract.pocatekPojisteni.slice(0, 4)}. Částky sjednané před lety mají dnes nižší kupní sílu; je dobré je porovnat s dnešním příjmem a dluhy.`,
    );
  }

  dospeli.forEach((osoba, i) => {
    const a = profile.dospeli[i];
    if (!a) return;
    const ostatniPrijem = profile.dospeli.reduce((s, d, j) => (j === i ? s : s + d.prijem), 0);
    const vek = osoba.vek ?? 40;
    const letDoDuchodu = Math.max(1, PARAMS.duchodovyVek - vek);
    const pridej = (riziko: string, ma: number, minimum: number, optimum: number, text: string, jednotka: "Kč" | "Kč/den" = "Kč") => {
      const s = stav(ma, minimum, optimum);
      nalezy.push({
        osoba: osoba.oznaceni,
        riziko,
        stav: s,
        ma,
        minimum,
        optimum,
        jednotka,
        text,
      });
    };

    // Smrt
    {
      const letPodpory = profile.vekNejmladsihoDitete !== null ? Math.max(3, 20 - profile.vekNejmladsihoDitete) : 3;
      const ma = soucet(osoba, (c) => c.kryjeSmrt, renta(letPodpory));
      const pozustali = dospeli.length > 1 || maDeti;
      const vdovsky = dospeli.length > 1 ? vdovskyDuchod(a) : 0;
      const sirotci = maDeti ? sirotciDuchod(a) : 0;
      // Vdovský důchod trvá rok; déle jen při péči o nezaopatřené dítě. Bez dětí ho proto počítáme jen v prvním roce.
      const trvale = maDeti ? vdovsky + sirotci : 0;
      const vydajePo = vydajeBezSplatek * 0.8;
      const rodinaVyjde = ostatniPrijem + trvale >= vydajePo + profile.splatky;
      const mezera = Math.max(0, vydajePo - ostatniPrijem - trvale);
      const prvniRok = maDeti ? 0 : 12 * Math.min(mezera, vdovsky);
      const minimum = !pozustali || rodinaVyjde ? 0 : zaokrouhli(profile.dluhy + kapitalizace(mezera, letPodpory) - prvniRok);
      const optimum = pozustali ? Math.max(minimum, zaokrouhli(PARAMS.smrtRocnichPrijmu * 12 * a.prijem)) : 0;
      const odStatu = maDeti
        ? `Pozůstalí by od státu dostávali odhadem ${kc(vdovsky + sirotci)} měsíčně${vdovsky ? " (vdovský a sirotčí důchod)" : " (sirotčí důchod)"}.`
        : `Vdovský nebo vdovecký důchod, odhadem ${kc(vdovsky)} měsíčně, stát bez nezaopatřených dětí zpravidla vyplácí jen rok.`;
      pridej(
        "Smrt",
        ma,
        minimum,
        optimum,
        pozustali
          ? `${odStatu} Minimum pokrývá doplacení dluhů a chybějící příjem rodiny. Optimum vychází z trojnásobku ročního příjmu, který pro případ smrti uvádí Ministerstvo financí.`
          : "Podle vašich odpovědí na příjmu této osoby nikdo nezávisí, pojištění smrti proto nehodnotíme jako nutné.",
      );
      if (maRentu(osoba, (c) => c.kryjeSmrt)) {
        nalezy[nalezy.length - 1].vyhrada =
          `Část krytí se vyplácí jako měsíční renta. Přepočítáváme ji na jednorázovou částku, jako by se vyplácela ${letPodpory} ${letPodpory < 5 ? "roky" : "let"}; skutečnou dobu výplaty určuje smlouva.`;
      }
    }

    // Invalidita
    for (const stupen of [3, 2, 1] as const) {
      const ma = soucet(osoba, (c) => c.invaliditaStupne.includes(stupen), renta(letDoDuchodu));
      const duchod = invalidniDuchod(a, stupen);
      const zbytkovyPrijem = stupen === 1 ? a.prijem * 0.5 : 0;
      const prijemDomacnosti = ostatniPrijem + duchod + zbytkovyPrijem;
      const minimum = prijemDomacnosti >= profile.vydaje ? 0 : zaokrouhli(profile.dluhy + kapitalizace(vydajeBezSplatek - prijemDomacnosti, letDoDuchodu));
      const optimum = zaokrouhli(kapitalizace(a.prijem - duchod - zbytkovyPrijem, letDoDuchodu));
      const rimsky = ["I.", "II.", "III."][stupen - 1];
      pridej(
        `Invalidita ${rimsky} stupně`,
        ma,
        minimum,
        optimum,
        `Stát by vyplácel odhadem ${kc(duchod)} měsíčně${
          stupen === 1 ? ", počítáme s polovičním výdělkem" : ", počítáme bez vlastního výdělku"
        }. Minimum udrží domácnost v chodu, optimum nahradí příjem do ${PARAMS.duchodovyVek} let.`,
      );
      if (maRentu(osoba, (c) => c.invaliditaStupne.includes(stupen))) {
        nalezy[nalezy.length - 1].vyhrada =
          `Část krytí se vyplácí jako měsíční renta. Přepočítáváme ji na jednorázovou částku, jako by se vyplácela do ${PARAMS.duchodovyVek} let; skutečnou dobu výplaty určuje smlouva.`;
      }
    }

    // Připojištění invalidity často kryje víc stupňů najednou. Když stejné
    // připojištění kryje i nižší stupeň, kterému do minima chybí aspoň tolik,
    // doplní se vyšší stupeň jeho navýšením.
    {
      const stupne = [3, 2, 1] as const;
      const inv = nalezy.slice(-3);
      const chybi = (k: number) => (inv[k].stav === "nedostatecne" ? inv[k].minimum - inv[k].ma : 0);
      const spolecne = (x: number, y: number) =>
        osoba.pojisteni.some((c) => !c.kryjeSmrt && c.castka > 0 && c.invaliditaStupne.includes(x) && c.invaliditaStupne.includes(y));
      inv.forEach((n, k) => {
        if (chybi(k) <= 0) return;
        n.doplniJinyStupen = stupne.some((nizsi, j) => nizsi < stupne[k] && chybi(j) >= chybi(k) && spolecne(stupne[k], nizsi));
      });
    }

    // Závažná onemocnění
    {
      const ma = soucet(osoba, (c) => c.typ === "zavazna_onemocneni");
      const zaklad = Math.max(a.prijem, profile.vydaje / Math.max(1, dospeli.length) / 2);
      pridej(
        "Závažná onemocnění",
        ma,
        zaokrouhli(zaklad * 6, 50_000),
        zaokrouhli(zaklad * 24, 50_000),
        "Minimum odpovídá půl roku příjmu, optimum dvěma rokům léčby a rekonvalescence.",
      );
    }

    // Pracovní neschopnost
    if (a.status === "zamestnanec" || a.status === "osvc") {
      const ma = soucet(
        osoba,
        (c) => c.typ === "pracovni_neschopnost" && c.jednotka !== "jednorazove",
        (castka, c) => (c.jednotka === "mesicni" ? Math.round(castka / 30) : castka),
      );
      const odStatuDen =
        a.status === "zamestnanec" ? nemocenskeDen(hrubaMzda(a.prijem)) : a.nemocenske ? nemocenskeDen(PARAMS.nemocenskeOsvcMinimalniZaklad) : 0;
      const optimum = Math.max(0, Math.round((a.prijem / 30 - odStatuDen) / 50) * 50);
      const nutne = Math.max(0, (profile.vydaje - ostatniPrijem) / 30 - odStatuDen);
      const minimum = mesiceRezerv >= 12 ? 0 : Math.round(nutne / 50) * 50;
      pridej(
        "Pracovní neschopnost",
        ma,
        minimum,
        optimum,
        `${
          a.status === "osvc" && !a.nemocenske
            ? "Bez dobrovolného nemocenského pojištění od státu při nemoci nepřijde nic."
            : `Od státu by od 15. dne nemoci přišlo odhadem ${kc(odStatuDen * 30)} měsíčně${
                a.status === "osvc" ? `, počítáme s nejnižším základem ${kc(PARAMS.nemocenskeOsvcMinimalniZaklad)}` : ""
              }.`
        } Úspory pokryjí zhruba ${Math.floor(mesiceRezerv)} měsíců výdajů${mesiceRezerv >= 12 ? ", proto toto pojištění není nezbytné" : ""}.`,
        "Kč/den",
      );
    }

    // Trvalé následky úrazu
    {
      const ma = soucet(osoba, (c) => c.typ === "trvale_nasledky");
      pridej("Trvalé následky úrazu", ma, 0, 1_000_000, "Doplňkové krytí; těžké následky úrazu řeší hlavně pojištění invalidity.");
    }

    const konecRok = contract.konecPojisteni ? Number(contract.konecPojisteni.slice(0, 4)) : null;
    if (konecRok && osoba.vek !== null) {
      const vekNaKonci = osoba.vek + (konecRok - dnes.getFullYear());
      if (vekNaKonci < 60) {
        varovani.push(`${osoba.oznaceni}: pojištění končí zhruba v ${vekNaKonci} letech, tedy dřív, než skončí pracovní život.`);
      }
    }
    const klesajiciInv = osoba.pojisteni.filter((c) => c.invaliditaStupne.length && c.klesajici);
    if (klesajiciInv.length) {
      const dopocitano = klesajiciInv.every((c) => c.rocniPokles && contract.pocatekPojisteni);
      const rocne = klesajiciInv.reduce((s, c) => s + (c.rocniPokles ?? 0), 0);
      // Výhrada patří k riziku: stojí u nejvyššího stupně, kterého se klesání týká, a zmíní ostatní.
      const stupne = ([3, 2, 1] as const).filter((s) => klesajiciInv.some((c) => c.invaliditaStupne.includes(s)));
      const RIMSKY = { 1: "I.", 2: "II.", 3: "III." };
      const nalez = nalezy.find((n) => n.osoba === osoba.oznaceni && n.riziko === `Invalidita ${RIMSKY[stupne[0]]} stupně`);
      const plati = stupne.length === 3 ? " Platí pro všechny stupně invalidity." : stupne.length === 2 ? ` Platí i pro ${RIMSKY[stupne[1]]} stupeň.` : "";
      if (nalez) {
        nalez.vyhrada =
          (nalez.vyhrada ? `${nalez.vyhrada} ` : "") +
          (dopocitano
            ? `Částka každý rok klesá, dohromady o ${kc(rocne)}. Počítáme s dnešní výší; smlouvu je dobré zkontrolovat každé 2–3 roky.`
            : "Částka každý rok klesá. Počítáme s částkou ze smlouvy, dnešní krytí může být nižší.") +
          plati;
      }
    }
  });

  for (const dite of deti) {
    const vo = soucet(dite, (c) => c.typ === "zavazna_onemocneni");
    const tn = soucet(dite, (c) => c.typ === "trvale_nasledky");
    nalezy.push({
      osoba: dite.oznaceni,
      riziko: "Závažná onemocnění a trvalé následky",
      stav: vo >= 500_000 && tn >= 500_000 ? "ok" : "hrana",
      ma: Math.min(vo, tn),
      minimum: 0,
      optimum: 500_000,
      jednotka: "Kč",
      text: `Závažná onemocnění ${kc(vo)}, trvalé následky úrazu ${kc(tn)}. U dítěte jde o náklady na péči a výpadek příjmu rodiče, který s ním zůstane doma.`,
    });
  }

  for (const osoba of contract.osoby) {
    for (const c of osoba.pojisteni) {
      if ((c.typ === "denni_odskodne" || c.typ === "hospitalizace") && c.pojistneMesicne) {
        uspory.push({ osoba: osoba.oznaceni, nazev: c.nazev, pojistne: c.pojistneMesicne });
      }
    }
  }

  return {
    nalezy,
    uspory,
    varovani: [...new Set(varovani)],
    predpoklady: [
      `Státní dávky jsou odhad podle parametrů pro rok ${PARAMS.rok}. Hrubou mzdu dopočítáváme z čisté bez slev na děti a předpokládáme pojištění od ${PARAMS.zacatekPojisteni} let bez přerušení. Přesný podklad je informativní osobní list důchodového pojištění od ČSSZ.`,
      `Počítáme s důchodovým věkem ${PARAMS.duchodovyVek} let. Lidem narozeným po roce 1965 ho zákon postupně zvyšuje, nejvýše na 67 let.`,
      "Vdovský a vdovecký důchod náleží jen manželům a registrovaným partnerům. Po prvním roce ho stát vyplácí jen při péči o nezaopatřené dítě a v několika dalších případech. Sirotčí důchod počítáme pro jedno dítě.",
      `Dlouhodobý výpadek příjmu přepočítáváme na jednorázovou částku s reálným výnosem ${PARAMS.realnyVynos * 100} % ročně.`,
      "Při invaliditě II. a III. stupně nepočítáme s žádným vlastním výdělkem, při I. stupni s polovičním.",
      "Minimum a optimum jsou naše orientační pravidla, žádný předpis je nestanoví. Jen optimum pro případ smrti vychází z částky, kterou uvádí Ministerstvo financí.",
      "Stav jednotlivých rizik vychází jen z výše a struktury krytí. Výluky z pojistných podmínek uvádíme zvlášť a do stavu se nepromítají.",
      "Připojištění invalidity, které kryje víc stupňů, započítáváme do všech z nich.",
    ],
  };
}
