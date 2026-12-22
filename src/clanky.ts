/** Drobné chování stránek s články: filtr kategorií ve výpisu, zvýraznění právě čtené části v obsahu článku a kalkulačka dodanění. */

const stitky = [...document.querySelectorAll<HTMLButtonElement>(".art-chip")];
for (const stitek of stitky) {
  stitek.addEventListener("click", () => {
    const filtr = stitek.dataset.filtr ?? "";
    for (const s of stitky) {
      s.classList.toggle("active", s === stitek);
      s.setAttribute("aria-pressed", String(s === stitek));
    }
    for (const polozka of document.querySelectorAll<HTMLElement>("[data-kategorie]")) polozka.hidden = filtr !== "" && polozka.dataset.kategorie !== filtr;
  });
}

const odkazy = [...document.querySelectorAll<HTMLAnchorElement>(".art-toc-item")];
const casti = odkazy.map((o) => document.getElementById(decodeURIComponent(o.hash.slice(1)))).filter((c): c is HTMLElement => !!c);
if (casti.length) {
  const oznac = () => {
    // Aktivní je poslední část, jejíž nadpis už je nad horní třetinou okna.
    let aktivni = casti[0];
    for (const c of casti) if (c.getBoundingClientRect().top < window.innerHeight / 3) aktivni = c;
    for (const o of odkazy) o.classList.toggle("active", o.hash === `#${aktivni.id}`);
  };
  addEventListener("scroll", oznac, { passive: true });
  oznac();
}

// Kalkulačka je jen v jednom článku, proto se její kód načítá až tam.
const kalkulacka = document.getElementById("kalkulacka-dodaneni");
if (kalkulacka) void import("./kalkulacka/formular").then((m) => m.zapniKalkulacku(kalkulacka));
