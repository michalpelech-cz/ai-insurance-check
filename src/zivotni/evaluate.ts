import { PARAMS } from "./params";
import { aktualniCastka, type Contract, type Coverage, type Person } from "./schema";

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
  /** Odhad ceny navýšení na minimum podle sazeb ve smlouvě (Kč/měsíc). */
  cenaDoplneni: number | null;
  /** Nejlevnější sazba ve smlouvě pro toto riziko (Kč měsíčně za jednotku krytí). */
  sazba: number | null;
  /** Krytí po nutných úpravách, včetně toho, co přinese navýšení jiného stupně invalidity. */
  poNutnychUpravach: number;
  /** Jen invalidita: stupeň a připojištění, kterými ho lze ve smlouvě navýšit. */
  stupen?: 1 | 2 | 3;
  moznosti?: MoznostInvalidity[];
}

/** Druh připojištění invalidity ve smlouvě: které stupně kryje a za kolik (Kč měsíčně za 1 Kč částky). */
export interface MoznostInvalidity {
  stupne: number[];
  sazba: number;
}

/** Různé druhy připojištění invalidity u osoby, od každého nejlevnější sazba. Kombinace se smrtí se nepočítají. */
export function moznostiInvalidity(p: Person): MoznostInvalidity[] {
  const podleStupnu = new Map<string, MoznostInvalidity>();
  for (const c of p.pojisteni) {
    if (!c.invaliditaStupne.length || c.kryjeSmrt || !c.pojistneMesicne || c.castka <= 0) continue;
    const stupne = [...c.invaliditaStupne].sort();
    const klic = stupne.join(",");
    const sazba = c.pojistneMesicne / c.castka;
    const dosud = podleStupnu.get(klic);
    if (!dosud || sazba < dosud.sazba) podleStupnu.set(klic, { stupne, sazba });
  }
  return [...podleStupnu.values()];
}

/**
 * Vybere připojištění, které je nejlevnější v přepočtu na jeden potřebný stupeň.
 * `potrebne` jsou stupně, které se mají navýšit, `zakazane` ty, které už růst nesmí.
 */
export function vyberMoznost(
  moznosti: MoznostInvalidity[],
  potrebne: number[],
  zakazane: number[] = [],
): MoznostInvalidity | null {
  let nej: MoznostInvalidity | null = null;
  let nejCena = Infinity;
  for (const m of moznosti) {
    const uzitek = m.stupne.filter((x) => potrebne.includes(x)).length;
    if (!uzitek || m.stupne.some((x) => zakazane.includes(x))) continue;
    if (m.sazba / uzitek < nejCena) [nej, nejCena] = [m, m.sazba / uzitek];
  }
  return nej;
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
  return mesicne * 12 * ((1 - Math.pow(1 + r, -let_)) / r);
}

function redukovanyZaklad(ovz: number): number {
  const p = PARAMS;
  const pasmo1 = Math.min(ovz, p.redukcniHranice1) * p.zapocetDoHranice1;
  const pasmo2 =
    Math.max(0, Math.min(ovz, p.redukcniHranice2) - p.redukcniHranice1) * p.zapocetMeziHranicemi;
  return pasmo1 + pasmo2;
}

/** Odhad osobního vyměřovacího základu z údajů v dotazníku. */
export function odhadVymerovacihoZakladu(a: AdultProfile): number {
  if (a.status === "osvc") return a.vymerovaciZaklad ?? a.prijem * 0.5;
  return a.prijem / 0.76; // hrubá mzda z čisté, orientačně
}

/** Procentní výměra invalidního důchodu III. stupně (bez základní výměry). */
function procentniVymera3(a: AdultProfile): number {
  const roky = PARAMS.duchodovyVek - PARAMS.zacatekPojisteni;
  return redukovanyZaklad(odhadVymerovacihoZakladu(a)) * PARAMS.procentoZaRok * roky;
}

export function invalidniDuchod(a: AdultProfile, stupen: 1 | 2 | 3): number {
  const delitel = stupen === 3 ? 1 : stupen === 2 ? 2 : 3;
  return Math.round(procentniVymera3(a) / delitel + PARAMS.zakladniVymera);
}

export function pozustalostniDuchody(zemrely: AdultProfile, maDeti: boolean): number {
  const pv = procentniVymera3(zemrely);
  const vdovsky = pv * PARAMS.vdovskyPodil + PARAMS.zakladniVymera;
  const sirotci = maDeti ? pv * PARAMS.sirotciPodil + PARAMS.zakladniVymera : 0;
  return Math.round(vdovsky + sirotci);
}


/** Nejlevnější sazba (Kč měsíčně za 1 Kč pojistné částky) mezi pojištěními, která riziko kryjí. */
function sazba(p: Person, f: (c: Coverage) => boolean): number | null {
  const sazby = p.pojisteni
    .filter((c) => f(c) && c.pojistneMesicne && c.castka > 0)
    .map((c) => c.pojistneMesicne! / c.castka);
  return sazby.length ? Math.min(...sazby) : null;
}

function stav(ma: number, minimum: number, optimum: number): Stav {
  if (ma < minimum * 0.95) return "nedostatecne";
  if (ma < optimum * 0.8) return "hrana";
  return "ok";
}

const kc = (x: number) => `${Math.round(x).toLocaleString("cs-CZ")} Kč`;

export function evaluate(contract: Contract, profile: Profile, dnes: Date = new Date()): Report {
  /** Součet dnešních částek; klesající pojištění se počítají v aktuální výši. */
  const soucet = (p: Person, f: (c: Coverage) => boolean) =>
    p.pojisteni
      .filter(f)
      .reduce((s, c) => s + aktualniCastka(c, contract.pocatekPojisteni, dnes), 0);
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

  dospeli.forEach((osoba, i) => {
    const a = profile.dospeli[i];
    if (!a) return;
    const ostatniPrijem = profile.dospeli.reduce((s, d, j) => (j === i ? s : s + d.prijem), 0);
    const vek = osoba.vek ?? 40;
    const letDoDuchodu = Math.max(1, PARAMS.duchodovyVek - vek);
    const pridej = (
      riziko: string,
      ma: number,
      minimum: number,
      optimum: number,
      text: string,
      rate: number | null,
      jednotka: "Kč" | "Kč/den" = "Kč",
    ) => {
      const s = stav(ma, minimum, optimum);
      const chybi = Math.max(0, minimum - ma);
      nalezy.push({
        osoba: osoba.oznaceni,
        riziko,
        stav: s,
        ma,
        minimum,
        optimum,
        jednotka,
        text,
        cenaDoplneni: s === "nedostatecne" && rate ? Math.round(chybi * rate) : null,
        sazba: rate,
        poNutnychUpravach: s === "nedostatecne" ? Math.max(ma, minimum) : ma,
      });
    };

    // Smrt
    {
      const ma = soucet(osoba, (c) => c.kryjeSmrt);
      const duchody = dospeli.length > 1 || maDeti ? pozustalostniDuchody(a, maDeti) : 0;
      const pozustali = dospeli.length > 1 || maDeti;
      const vydajePo = vydajeBezSplatek * 0.8;
      const letPodpory =
        profile.vekNejmladsihoDitete !== null ? Math.max(3, 20 - profile.vekNejmladsihoDitete) : 3;
      const rodinaVyjde = ostatniPrijem + duchody >= vydajePo + profile.splatky;
      const minimum = !pozustali
        ? 0
        : rodinaVyjde
          ? 0
          : zaokrouhli(
              profile.dluhy + kapitalizace(vydajePo - ostatniPrijem - duchody, letPodpory),
            );
      const optimum = pozustali
        ? zaokrouhli((rodinaVyjde ? 0 : profile.dluhy) + 24 * a.prijem)
        : 0;
      pridej(
        "Smrt",
        ma,
        minimum,
        optimum,
        pozustali
          ? `Pozůstalí by od státu dostávali odhadem ${kc(duchody)} měsíčně. Minimum pokrývá doplacení dluhů a chybějící příjem rodiny, optimum přidává dva roční příjmy.`
          : "Podle vašich odpovědí na příjmu této osoby nikdo nezávisí, pojištění smrti proto nehodnotíme jako nutné.",
        sazba(osoba, (c) => c.kryjeSmrt),
      );
    }

    // Invalidita
    for (const stupen of [3, 2, 1] as const) {
      const ma = soucet(osoba, (c) => c.invaliditaStupne.includes(stupen));
      const duchod = invalidniDuchod(a, stupen);
      const zbytkovyPrijem = stupen === 1 ? a.prijem * 0.5 : 0;
      const prijemDomacnosti = ostatniPrijem + duchod + zbytkovyPrijem;
      const minimum =
        prijemDomacnosti >= profile.vydaje
          ? 0
          : zaokrouhli(
              profile.dluhy + kapitalizace(vydajeBezSplatek - prijemDomacnosti, letDoDuchodu),
            );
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
        sazba(osoba, (c) => c.invaliditaStupne.includes(stupen)),
      );
    }

    // Připojištění invalidity často kryje víc stupňů najednou, proto se
    // doplnění na minimum počítá pro všechny tři stupně společně.
    {
      const moznosti = moznostiInvalidity(osoba);
      const inv = nalezy.slice(-3);
      inv.forEach((n, k) => {
        n.stupen = ([3, 2, 1] as const)[k];
        n.moznosti = moznosti;
      });
      const chybi = new Map<number, number>(inv.map((n) => [n.stupen!, n.stav === "nedostatecne" ? n.minimum - n.ma : 0]));
      const pridano = new Map<number, number>(inv.map((n) => [n.stupen!, 0]));
      const cena = new Map<number, number>(inv.map((n) => [n.stupen!, 0]));
      for (;;) {
        const potrebne = [...chybi].filter(([, x]) => x > 0).map(([st]) => st);
        const m = vyberMoznost(moznosti, potrebne);
        if (!m) break;
        const kryte = m.stupne.filter((x) => potrebne.includes(x));
        const castka = Math.min(...kryte.map((x) => chybi.get(x)!));
        for (const x of m.stupne) {
          chybi.set(x, (chybi.get(x) ?? 0) - castka);
          pridano.set(x, (pridano.get(x) ?? 0) + castka);
        }
        // Cena se uvádí u nejnižšího z doplňovaných stupňů.
        const kam = Math.min(...kryte);
        cena.set(kam, cena.get(kam)! + castka * m.sazba);
      }
      for (const n of inv) {
        n.poNutnychUpravach = Math.max(n.poNutnychUpravach, n.ma + pridano.get(n.stupen!)!);
        if (n.stav === "nedostatecne" && chybi.get(n.stupen!)! <= 0) {
          n.cenaDoplneni = Math.round(cena.get(n.stupen!)!);
        }
      }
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
        sazba(osoba, (c) => c.typ === "zavazna_onemocneni"),
      );
    }

    // Pracovní neschopnost
    if (a.status === "zamestnanec" || a.status === "osvc") {
      const ma = soucet(osoba, (c) => c.typ === "pracovni_neschopnost" && c.jednotka === "denni");
      const odStatuDen =
        a.status === "zamestnanec"
          ? (a.prijem * PARAMS.nemocenskaZamestnanecPodil) / 30
          : a.nemocenske
            ? PARAMS.nemocenskaOsvcMinimumDen
            : 0;
      const optimum = Math.max(0, Math.round((a.prijem / 30 - odStatuDen) / 50) * 50);
      const nutne = Math.max(0, (profile.vydaje - ostatniPrijem) / 30 - odStatuDen);
      const minimum = mesiceRezerv >= 12 ? 0 : Math.round(nutne / 50) * 50;
      pridej(
        "Pracovní neschopnost",
        ma,
        minimum,
        optimum,
        `Od státu by při nemoci přišlo odhadem ${kc(odStatuDen * 30)} měsíčně. Úspory pokryjí zhruba ${Math.floor(mesiceRezerv)} měsíců výdajů${
          mesiceRezerv >= 12 ? ", proto toto pojištění není nezbytné" : ""
        }.`,
        sazba(osoba, (c) => c.typ === "pracovni_neschopnost"),
        "Kč/den",
      );
    }

    // Trvalé následky úrazu
    {
      const ma = soucet(osoba, (c) => c.typ === "trvale_nasledky");
      pridej(
        "Trvalé následky úrazu",
        ma,
        0,
        1_000_000,
        "Doplňkové krytí; těžké následky úrazu řeší hlavně pojištění invalidity.",
        sazba(osoba, (c) => c.typ === "trvale_nasledky"),
      );
    }

    const konecRok = contract.konecPojisteni ? Number(contract.konecPojisteni.slice(0, 4)) : null;
    if (konecRok && osoba.vek !== null) {
      const vekNaKonci = osoba.vek + (konecRok - dnes.getFullYear());
      if (vekNaKonci < 60) {
        varovani.push(
          `${osoba.oznaceni}: pojištění končí zhruba v ${vekNaKonci} letech, tedy dřív, než skončí pracovní život.`,
        );
      }
    }
    const klesajiciInv = osoba.pojisteni.filter((c) => c.invaliditaStupne.length && c.klesajici);
    if (klesajiciInv.length) {
      const dopocitano = klesajiciInv.every((c) => c.rocniPokles && contract.pocatekPojisteni);
      const rocne = klesajiciInv.reduce((s, c) => s + (c.rocniPokles ?? 0), 0);
      varovani.push(
        dopocitano
          ? `${osoba.oznaceni}: částky pro invaliditu každý rok klesají, dohromady o ${kc(rocne)}. Hodnocení počítá s dnešní výší; smlouvu je dobré zkontrolovat každé 2–3 roky.`
          : `${osoba.oznaceni}: částky pro invaliditu každý rok klesají. Hodnocení počítá s částkou uvedenou ve smlouvě, dnešní krytí může být nižší.`,
      );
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
      cenaDoplneni: null,
      sazba: null,
      poNutnychUpravach: Math.min(vo, tn),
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
      `Státní dávky jsou odhad podle parametrů pro rok ${PARAMS.rok}; přesný podklad je informativní osobní list důchodového pojištění od ČSSZ.`,
      `Dlouhodobý výpadek příjmu se přepočítává na jednorázovou částku s reálným výnosem ${PARAMS.realnyVynos * 100} % ročně.`,
      "Při invaliditě II. a III. stupně se nepočítá s žádným vlastním výdělkem, při I. stupni s polovičním.",
      "Stav jednotlivých rizik vychází jen z výše a struktury krytí. Výluky z pojistných podmínek jsou uvedené zvlášť a do stavu se nepromítají.",
      "Připojištění invalidity, které kryje víc stupňů, se v návrhu započítává do všech z nich; jeho cena je uvedená u nejnižšího doplňovaného stupně.",
      "Ceny navýšení jsou odhad ze sazeb v nahrané smlouvě; skutečnou cenu a případné zkoumání zdravotního stavu určí pojišťovna.",
    ],
  };
}
