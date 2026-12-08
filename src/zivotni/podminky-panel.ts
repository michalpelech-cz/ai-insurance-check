import { $, ikona, t } from "../jadro/dom";
import { MAX_ZNAKU_PODMINEK, naZaznam, PodminkySchema, typySmlouvy, vypadaJakoSmlouva } from "./podminky";
import { najdiProdukt, type ProductRecord, podminkyProSmlouvu } from "./produkty";
import type { Contract } from "./schema";

export const DATABAZE = Object.values(import.meta.glob<ProductRecord>("../../data/produkty/*.json", { eager: true, import: "default" }));

/** Podmínky, které uživatel nahrál k této smlouvě; žijí jen v paměti stránky. */
export const NAHRANE = new WeakMap<Contract, ProductRecord>();

const CO_SE_STANE =
  "Text podmínek se odešle AI ke čtení. Samotný dokument neukládáme. Uložíme jen přehled výluk, který z něj vznikne, aby ho po naší kontrole mohli využít další lidé se stejným produktem.";
const TLACITKO = `${ikona("upload")}Nahrát pojistné podmínky`;

export function podminkyHtml(c: Contract): string {
  const zDatabaze = najdiProdukt(c, DATABAZE);
  const zaznam = zDatabaze ?? NAHRANE.get(c);
  if (!zaznam) {
    return `<div class="terms-banner no-print" id="podminky">
      <div class="tb-row">
        <span class="tb-icon">${ikona("file-plus", 20)}</span>
        <div class="tb-copy">
          <h2>Výsledek zatím nezahrnuje výluky</h2>
          <p>${t("Nahrajte pojistné podmínky (PDF) a doplníme, kdy pojišťovna plní a kdy ne. Pojišťovna je posílá spolu se smlouvou.")}</p>
        </div>
        <button type="button" class="btn primary" id="nahrat-podminky">${TLACITKO}</button>
        <input type="file" id="soubor-podminek" accept="application/pdf,.pdf" hidden />
      </div>
      <p class="form-error" id="chyba-podminek" role="alert"></p>
      <details class="tb-note">
        <summary>${ikona("lock", 13)}<span>${t("Podmínky jsou obecný dokument bez vašich údajů. Uložíme jen přehled výluk, ne dokument. Smlouvu sem nenahrávejte.")} <u>Co se s podmínkami stane?</u></span></summary>
        <p>${t(CO_SE_STANE)}</p>
      </details>
    </div>`;
  }
  const p = podminkyProSmlouvu(c, zaznam);
  return `<div class="panel" id="podminky"><h2>Co říkají pojistné podmínky</h2>
    <p>${
      zDatabaze
        ? t(`${p.produkt}, verze ${p.verze}. Ověřte, že vaše smlouva odkazuje na stejnou verzi.`)
        : t(
            `${p.produkt}${p.verze ? `, ${p.verze}` : ""}. Tento přehled vytvořila AI z dokumentu, který jste nahráli, a nikdo ho nekontroloval. Berte ho jako vodítko a důležité body si ověřte v uvedených článcích podmínek.`,
          )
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
export function nahraniPodminek(c: Contract) {
  const tlacitko = document.getElementById("nahrat-podminky") as HTMLButtonElement | null;
  if (!tlacitko) return;
  const vstup = $<HTMLInputElement>("soubor-podminek");
  const chyba = (zprava: string) => {
    $("chyba-podminek").textContent = zprava;
    tlacitko.disabled = false;
    tlacitko.innerHTML = TLACITKO;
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
          ? "Nepodařilo se spojit se službou. Zkontrolujte připojení a zkuste to znovu."
          : "Podmínky se nepodařilo přečíst. Zkuste to prosím znovu.",
      );
    }
  });
}
