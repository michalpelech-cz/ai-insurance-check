import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { DEMO_CONTRACT } from "../src/zivotni/demo";
import { OSOBNI, PORADCE, smlouvaSPokyny, zkusebniFaktura, zkusebniSmlouva } from "./smlouva";

/** Zachytí vše, co stránka pošle na server, a odpoví místo něj. */
async function nahradServer(page: Page, smlouva: object = DEMO_CONTRACT) {
  const odeslano: { cesta: string; telo: string }[] = [];
  await page.route("**/api/**", async (route) => {
    const cesta = new URL(route.request().url()).pathname;
    odeslano.push({ cesta, telo: route.request().postData() ?? "" });
    const telo = cesta === "/api/extract" ? { ...smlouva, zbyleUdaje: [] } : { ok: true };
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(telo) });
  });
  return odeslano;
}

async function nahrajSmlouvu(page: Page) {
  await page.goto("/");
  await page.setInputFiles("#soubor", { name: "smlouva.pdf", mimeType: "application/pdf", buffer: await zkusebniSmlouva() });
  await expect(page.locator("#dokument .ln").first()).toBeVisible();
}

/** Označí v náhledu textu daný úsek, jako by ho uživatel vybral myší. */
async function oznac(page: Page, text: string) {
  const nalezeno = await page.evaluate((hledany) => {
    const uzly = document.createTreeWalker(document.getElementById("dokument")!, NodeFilter.SHOW_TEXT);
    for (let uzel = uzly.nextNode() as Text | null; uzel; uzel = uzly.nextNode() as Text | null) {
      const i = uzel.data.indexOf(hledany);
      if (i < 0) continue;
      const rozsah = document.createRange();
      rozsah.setStart(uzel, i);
      rozsah.setEnd(uzel, i + hledany.length);
      const vyber = getSelection()!;
      vyber.removeAllRanges();
      vyber.addRange(rozsah);
      return true;
    }
    return false;
  }, text);
  expect(nalezeno).toBe(true);
}

test("úvodní stránka nenačítá nic od třetích stran", async ({ page }) => {
  const cizi: string[] = [];
  page.on("request", (r) => {
    const adresa = new URL(r.url());
    if (!["localhost", "127.0.0.1"].includes(adresa.hostname) && !["data:", "blob:"].includes(adresa.protocol)) cizi.push(r.url());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("životní pojištění");
  await expect(page.locator("#vybrat")).toBeVisible();
  await page.goto("/soukromi.html");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Soukromí a podmínky");
  await page.goto("/zdroje.html");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zdroje a metodika");
  await expect(page.locator('main a[href^="https://www.cssz.gov.cz/"]').first()).toBeVisible();
  await page.goto("/pruvodce");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Průvodce životním pojištěním");
  await page.goto("/pruvodce/investicni-zivotni-pojisteni");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Investiční životní pojištění");
  expect(cizi).toEqual([]);
});

test("jiný soubor než PDF odmítne se srozumitelnou hláškou", async ({ page }) => {
  await page.goto("/");
  await page.setInputFiles("#soubor", { name: "smlouva.jpg", mimeType: "image/jpeg", buffer: Buffer.from("obrazek") });
  await expect(page.locator("#chyba-nahrani")).toContainText("Fotky a skeny zatím neumíme přečíst");
  await expect(page.locator("#landing")).toBeVisible();
});

test("fakturu místo smlouvy zastaví už při nahrání a nic neodešle k rozpoznání", async ({ page }) => {
  const odeslano = await nahradServer(page);
  await page.goto("/");
  await page.setInputFiles("#soubor", { name: "faktura.pdf", mimeType: "application/pdf", buffer: await zkusebniFaktura() });
  await expect(page.locator("#chyba-nahrani")).toContainText("nevypadá jako smlouva životního pojištění");
  await expect(page.locator("#landing")).toBeVisible();
  expect(odeslano.filter((o) => o.cesta === "/api/extract")).toHaveLength(0);
  // Odhad se může splést, proto jde pokračovat i tak; text se i potom odešle až po kliknutí.
  await page.locator("#chyba-nahrani button").click();
  await expect(page.locator("#dokument .ln").first()).toBeVisible();
  expect(odeslano.filter((o) => o.cesta === "/api/extract")).toHaveLength(0);
});

test("smlouvu s připsanými pokyny pro AI zastaví při nahrání a nejde ji odeslat", async ({ page }) => {
  const odeslano = await nahradServer(page);
  await page.goto("/");
  await page.setInputFiles("#soubor", { name: "smlouva.pdf", mimeType: "application/pdf", buffer: await smlouvaSPokyny() });
  await expect(page.locator("#chyba-nahrani")).toContainText("pokyny pro AI");
  await expect(page.locator("#chyba-nahrani button")).toHaveCount(0);
  await expect(page.locator("#landing")).toBeVisible();
  expect(odeslano.filter((o) => o.cesta === "/api/extract")).toHaveLength(0);
});

test("stejný text se k rozpoznání podruhé neposílá", async ({ page }) => {
  const odeslano = await nahradServer(page);
  await nahrajSmlouvu(page);
  // Zavřená nápověda ke skrývání se po návratu do kroku znovu neukáže.
  await page.locator("#napoveda-rozumim").click();
  await expect(page.locator("#napoveda-skryti")).toBeHidden();
  await page.locator("#odeslat").click();
  await expect(page.locator("#pokracovat")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#napoveda-skryti")).toBeHidden();
  await page.locator("#odeslat").click();
  await expect(page.locator("#pokracovat")).toBeVisible();
  expect(odeslano.filter((o) => o.cesta === "/api/extract")).toHaveLength(1);
});

test("smlouvu, ve které není co hodnotit, k dotazníku nepustí; skončenou označí", async ({ page }) => {
  await nahradServer(page, { ...DEMO_CONTRACT, osoby: DEMO_CONTRACT.osoby.map((o) => ({ ...o, pojisteni: [] })) });
  await nahrajSmlouvu(page);
  await page.locator("#odeslat").click();
  await expect(page.locator("#krok")).toContainText("nenašla žádné pojištění");
  await expect(page.locator("#pokracovat")).toHaveCount(0);
  await page.goto("/kontrola?krok=4");
  await expect(page.locator("#landing")).toBeVisible();

  await page.unrouteAll();
  await nahradServer(page, { ...DEMO_CONTRACT, konecPojisteni: "2020-01-31" });
  await nahrajSmlouvu(page);
  await page.locator("#odeslat").click();
  await expect(page.locator("#krok")).toContainText("pojištění skončilo 31. 1. 2020");
  await expect(page.locator("#pokracovat")).toBeVisible();
});

test("celá kontrola: osobní údaje neopustí prohlížeč", async ({ page }) => {
  const chyby: string[] = [];
  page.on("pageerror", (e) => chyby.push(String(e)));
  const odeslano = await nahradServer(page);
  await nahrajSmlouvu(page);

  // Krok 2: automatika odstranila, co poznala, a před odesláním nic neodešlo.
  const dokument = page.locator("#dokument");
  for (const udaj of Object.values(OSOBNI)) await expect(dokument).not.toContainText(udaj);
  await expect(dokument).toContainText("1 500 000 Kč");
  expect(odeslano.filter((o) => o.cesta === "/api/extract")).toHaveLength(0);

  // Nápověda ke skrývání je vidět, dokud ji člověk nezavře nebo něco neskryje.
  await expect(page.locator("#napoveda-skryti")).toContainText("Chcete skrýt ještě něco dalšího?");

  // Jméno bez popisku zůstalo; uživatel ho skryje ručně a nahlásí jen typ údaje.
  await expect(dokument).toContainText(PORADCE);
  await oznac(page, PORADCE);
  await page.locator("#skryt-vyber").click();
  await expect(dokument).not.toContainText(PORADCE);
  await expect(dokument).toContainText("SKRYTO");
  await expect(page.locator("#napoveda-skryti")).toBeHidden();
  await page.locator('.hs-chips [data-typ="jmeno"]').click();
  await expect(page.locator("#co-skryto")).toBeHidden();

  await page.locator("#odeslat").click();

  // Krok 3: přehled toho, co AI přečetla.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Co AI přečetla ze smlouvy");
  await expect(page.locator(".coverage-list")).toContainText("Pojištěný 1");
  await page.locator("#pokracovat").click();

  // Krok 4: bez povinných údajů dál nepustí.
  await page.locator("#vyhodnotit").click();
  await expect(page.locator("#chyba-dotaznik")).toContainText("Doplňte nebo opravte");
  await page.fill("#prijem-0", "43210");
  await page.fill("#prijem-1", "38765");
  await page.fill("#vydaje", "51234");
  await page.fill("#splatky", "17890");
  await page.fill("#dluhy", "2345678");
  await page.fill("#rezervy", "123456");
  await page.locator("#vyhodnotit").click();

  // Krok 5: výsledek, shrnutí a upozornění.
  await expect(page.locator(".verdict-card")).toBeVisible();
  await expect(page.locator(".fix-card")).toContainText("Shrnutí");
  await expect(page.locator(".advice")).toContainText("Nejde o finanční poradenství");
  await expect(page.locator("#krok .detail-card").first()).toContainText("Podrobné hodnocení");
  await expect(page.locator("#krok")).not.toContainText("měsíčně navíc");

  // PDF vzniká v prohlížeči.
  const [stazeni] = await Promise.all([page.waitForEvent("download"), page.locator("#pdf").click()]);
  expect(
    readFileSync(await stazeni.path())
      .subarray(0, 5)
      .toString(),
  ).toBe("%PDF-");

  // Na server šel jen anonymní text, typ skrytého údaje a hrubý souhrn.
  const smlouvy = odeslano.filter((o) => o.cesta === "/api/extract");
  expect(smlouvy).toHaveLength(1);
  expect(smlouvy[0].telo).toContain("Invalidita III. stupně");
  const vse = odeslano.map((o) => o.telo).join("\n");
  for (const udaj of [...Object.values(OSOBNI), PORADCE, "Jana"]) expect(vse).not.toContain(udaj);

  const unik = odeslano.find((o) => o.cesta === "/api/unik");
  expect(JSON.parse(unik!.telo)).toMatchObject({ zdroj: "skryti", typ: "jmeno" });

  const statistika = odeslano.find((o) => o.cesta === "/api/statistika");
  expect(statistika).toBeTruthy();
  for (const presne of ["43210", "38765", "51234", "17890", "2345678", "123456"]) expect(statistika!.telo).not.toContain(presne);

  expect(chyby).toEqual([]);
});

test("s vypnutým přepínačem se do statistik nic neodešle", async ({ page }) => {
  const odeslano = await nahradServer(page);
  await nahrajSmlouvu(page);
  await page.locator("#odeslat").click();
  await page.locator("#pokracovat").click();
  await page.fill("#prijem-0", "40000");
  await page.fill("#prijem-1", "30000");
  await page.fill("#vydaje", "45000");
  await page.fill("#splatky", "0");
  await page.fill("#dluhy", "0");
  await page.fill("#rezervy", "0");
  await page.locator("#prispet").uncheck({ force: true });
  await page.locator("#vyhodnotit").click();
  await expect(page.locator(".verdict-card")).toBeVisible();
  expect(odeslano.filter((o) => o.cesta === "/api/statistika")).toHaveLength(0);
});

test("po obnovení stránky se kontrola smaže a začíná se znovu", async ({ page }) => {
  await nahradServer(page);
  await nahrajSmlouvu(page);
  await expect(page).toHaveURL(/\/kontrola\?krok=2/);
  await page.reload();
  await expect(page.locator("#landing")).toBeVisible();
  await expect(page.locator("#app")).toBeHidden();
});

test("značky v odpovědi modelu se vypíšou jako text, nespustí se", async ({ page }) => {
  // Model čte text od uživatele; kdyby vrátil kus HTML, nesmí se z něj stát součást stránky.
  const utok = '<img src=x onerror="window.__utok=1"><script>window.__utok=1</script>';
  const smlouva = {
    ...DEMO_CONTRACT,
    pojistovna: `Pojišťovna ${utok}`,
    produkt: `Produkt ${utok}`,
    osoby: DEMO_CONTRACT.osoby.map((o) => ({
      ...o,
      oznaceni: `${o.oznaceni} ${utok}`,
      pojisteni: o.pojisteni.map((k) => ({ ...k, kod: utok, nazev: `${k.nazev} ${utok}` })),
    })),
  };
  await nahradServer(page, smlouva);
  await nahrajSmlouvu(page);
  await page.locator("#odeslat").click();
  const bezZnacek = async () => {
    expect(await page.locator("#krok img[src='x'], #krok script").count()).toBe(0);
    expect(await page.evaluate(() => (window as { __utok?: number }).__utok)).toBeUndefined();
  };
  await expect(page.locator("#pokracovat")).toBeVisible();
  await expect(page.locator("#krok")).toContainText("<img src=x");
  await bezZnacek();
  await page.locator("#pokracovat").click();
  await page.fill("#prijem-0", "40000");
  await page.fill("#prijem-1", "30000");
  await page.fill("#vydaje", "45000");
  await page.fill("#splatky", "0");
  await page.fill("#dluhy", "0");
  await page.fill("#rezervy", "0");
  await bezZnacek();
  await page.locator("#vyhodnotit").click();
  await expect(page.locator(".verdict-card")).toBeVisible();
  await bezZnacek();
});

test("při vyčerpaném limitu to řekne hned při nahrání a smlouvu dál nepustí", async ({ page }) => {
  await page.route("**/api/**", async (route) => {
    const limit = new URL(route.request().url()).pathname === "/api/limit";
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(limit ? { volno: false, zaMinut: 42 } : { ok: true }) });
  });
  await page.goto("/");
  await page.setInputFiles("#soubor", { name: "smlouva.pdf", mimeType: "application/pdf", buffer: await zkusebniSmlouva() });
  await expect(page.locator("#chyba-nahrani")).toContainText("přibližně za 42 min");
  await expect(page.locator("#landing")).toBeVisible();
});

test("ukázková smlouva projde všemi kroky a do AI ani do statistik nic nepošle", async ({ page }) => {
  const odeslano = await nahradServer(page);
  await page.goto("/");
  await page.locator("#ukazka").click();
  // Krok 2 ukáže, že smyšlené osobní údaje z ukázky zmizely.
  await expect(page.locator("#dokument")).toContainText("Ukázková pojišťovna");
  await expect(page.locator("#dokument")).not.toContainText("Vzorov");
  await expect(page.locator("#dokument")).not.toContainText("example.com");
  await expect(page.locator("#privacy-text")).toContainText("Ukázková smlouva");
  await page.locator("#odeslat").click();
  await page.locator("#pokracovat").click();
  await page.locator("#vyhodnotit").click();
  await expect(page.locator("#pdf")).toBeVisible();
  expect(odeslano.filter((o) => ["/api/extract", "/api/statistika", "/api/limit"].includes(o.cesta))).toEqual([]);
});

test("průvodce: z homepage na článek, výpis, detail a zpět ke kontrole", async ({ page }) => {
  await page.goto("/");
  // Sekce na homepage odkazuje na články jejich názvem a na celý průvodce.
  await expect(page.locator(".ga-card h3 a")).toHaveCount(3);
  await expect(page.locator(".ga-more-row a")).toHaveCount(5);
  await page.locator("a.ga-more").click();
  await expect(page).toHaveURL(/\/pruvodce\/zruseni-zivotniho-pojisteni-a-dodaneni#kalkulacka-dodaneni$/);
  await expect(page.locator("#schema-dodaneni .sch-tag")).toHaveCount(3);
  await page.goto("/");
  await page.locator(".guide-link").click();
  await expect(page).toHaveURL(/\/pruvodce\/kontrola-zivotniho-pojisteni$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Jak zkontrolovat životní pojištění");
  await expect(page.locator(".art-key li")).toHaveCount(4);
  await page.locator(".art-crumbs a").first().click();
  await expect(page).toHaveURL(/\/pruvodce$/);
  await page.locator(".art-row", { hasText: "Výpověď životního pojištění" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Výpověď životního pojištění");
  // Otázky jsou rozbalovací a tabulka lhůt se vykreslila.
  await expect(page.locator(".art-table tbody tr")).toHaveCount(6);
  const otazka = page.locator(".art-faq details").nth(1);
  await expect(otazka.locator("p")).toBeHidden();
  await otazka.locator("summary").click();
  await expect(otazka.locator("p")).toBeVisible();
  // Odkaz v textu vede na jiný článek průvodce.
  await expect(page.locator('.art-body a[href="/pruvodce/odkupne-zivotni-pojisteni"]').first()).toBeVisible();
  // Výzva v článku vede na nahrání smlouvy na homepage.
  await page.locator(".art-cta-btn").first().click();
  await expect(page).toHaveURL(/\/#nahrat$/);
  await expect(page.locator("#vybrat")).toBeVisible();
});

test("kalkulačka dodanění počítá v prohlížeči a nic neodesílá", async ({ page }) => {
  const odeslano: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") odeslano.push(r.url());
  });
  await page.goto("/pruvodce/zruseni-zivotniho-pojisteni-a-dodaneni");
  const kd = page.locator("#kalkulacka-dodaneni");
  await expect(kd).toBeVisible();

  // Bez data uzavření se nepočítá a formulář řekne proč.
  await kd.getByRole("button", { name: "Spočítat" }).click();
  await expect(kd.locator(".kd-error")).toContainText("kdy byla smlouva uzavřena");

  await kd.getByLabel("Do 31. 12. 2023").check();
  await kd.getByLabel("Doba trvání smlouvy (měsíce)").fill("40");
  await kd.getByLabel("Váš věk v roce zrušení").fill("45");
  await kd.locator('input[name="maOdpocty"][value="ano"]').check();
  await kd.getByLabel(/Součet odpočtů/).fill("10 000");
  await kd.locator('input[name="maPrispevky"][value="ano"]').check();
  await kd.getByLabel(/Osvobozené příspěvky/).fill("30000");
  await kd.getByRole("button", { name: "Spočítat" }).click();

  const vysledek = kd.locator(".kd-result");
  await expect(vysledek.locator(".kd-status")).toHaveText("Pravděpodobně vzniká povinnost dodanit");
  await expect(vysledek.locator(".kd-line").last()).toContainText("6\u00a0000\u00a0Kč");
  await expect(vysledek).toContainText("Daňové přiznání podáváte vždy");
  await expect(kd.locator(".kd-disclaimer")).toBeVisible();

  // Převod na jinou smlouvu je výjimka.
  await kd.getByLabel(/Převod celého odkupného/).check();
  await kd.getByRole("button", { name: "Spočítat" }).click();
  await expect(vysledek.locator(".kd-status")).toHaveText("Dodanění se vás pravděpodobně netýká");
  await expect(vysledek.getByRole("link", { name: "Zkontrolujte svou smlouvu" })).toHaveAttribute("href", "/#nahrat");

  expect(odeslano).toEqual([]);
});
