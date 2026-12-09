/**
 * Malý server, který přepošle anonymizovaný text smlouvy (a na přání uživatele
 * text pojistných podmínek) modelu a vrátí strukturovaná data. Text neukládá ani nezapisuje do logu.
 */
import { createServer } from "node:http";
import Anthropic from "@anthropic-ai/sdk";
import { MAX_ZNAKU_PODMINEK, TYPY_SEKCI, type TypSekce } from "../src/zivotni/podminky";
import { mluviOPojisteni, podezrelePokyny } from "../src/zivotni/rozpoznani";
import { nahlasChybu } from "./chyby";
import { rozpoznej, VYCHOZI_MODEL } from "./extract";
import { povol, volnoProSmlouvu } from "./limity";
import { ulozKrok } from "./mereni";
import { ulozOhlas } from "./ohlasy";
import { prectiPodminky } from "./podminky";
import { ulozStatistiku } from "./statistiky";
import { ulozKeSchvaleni } from "./uloziste";
import { ulozHlaseni, ulozNalezyModelu } from "./uniky";
import { maWeb, vydej } from "./web";

const PORT = Number(process.env.PORT ?? 8787);
const MAX_BODY = 300_000;
/** Podmínky mívají desítky stran; tělo je JSON, proto rezerva na uvozovky a konce řádků. */
const MAX_BODY_PODMINKY = MAX_ZNAKU_PODMINEK * 4;
const MODEL = process.env.MODEL || VYCHOZI_MODEL;

function precti(req: import("node:http").IncomingMessage, limit = MAX_BODY): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > limit) {
        // Zbytek příliš velkého těla se už nečte, aby nezabíral paměť.
        req.removeAllListeners("data");
        req.resume();
        reject(new Error("too_large"));
      }
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

const CESTY = ["/api/extract", "/api/podminky", "/api/ohlas", "/api/statistika", "/api/unik", "/api/krok", "/api/limit"];

const server = createServer((req, res) => {
  // Žádná chyba při obsluze nesmí shodit celý server.
  obsluz(req, res).catch((e) => {
    nahlasChybu(e, req.url?.split("?")[0] ?? "");
    if (!res.headersSent) res.writeHead(500, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ chyba: "Chyba serveru." }));
  });
});
server.listen(PORT, () => console.log(`API běží na http://localhost:${PORT}, model ${MODEL}`));

// Při nasazení nové verze hosting pošle SIGTERM: rozdělané kontroly se nechají doběhnout, nové se už nepřijmou.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    server.close(() => process.exit(0));
    server.closeIdleConnections();
    // Pojistka, kdyby některé spojení zůstalo viset.
    setTimeout(() => process.exit(0), 25_000).unref();
  });
}

async function obsluz(req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse) {
  const odpovez = (kod: number, telo: unknown) => {
    res.writeHead(kod, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    });
    res.end(JSON.stringify(telo));
  };
  // HEAD posílají roboty, které si ověřují odkaz; tělo odpovědi za ně zahodí Node.
  if ((req.method === "GET" || req.method === "HEAD") && !req.url?.startsWith("/api/") && maWeb()) return vydej(req.url ?? "/", res);
  if (req.method !== "POST" || !CESTY.includes(req.url ?? "")) {
    return odpovez(404, { chyba: "not_found" });
  }
  // Jen JSON: cizí stránka tak nemůže požadavek poslat prostým formulářem z prohlížeče návštěvníka.
  if (!/^application\/json\b/i.test(req.headers["content-type"] ?? "")) return odpovez(415, { chyba: "Odeslání se nepovedlo. Zkuste to prosím znovu." });

  const druh = req.url === "/api/extract" ? "extract" : req.url === "/api/podminky" ? "podminky" : "drobne";
  /** Započítá požadavek do limitů; u volání modelu až po kontrole vstupu, aby nesmysly nevyčerpaly denní strop. */
  const prekrocen = () => {
    const limit = povol(req, druh);
    if (!limit.ok) odpovez(limit.kod, { chyba: limit.chyba });
    return !limit.ok;
  };
  if (druh === "drobne" && prekrocen()) return;

  try {
    if (req.url === "/api/limit") return odpovez(200, volnoProSmlouvu(req));
    if (req.url === "/api/krok") {
      const ok = await ulozKrok(JSON.parse(await precti(req, 200)));
      return odpovez(ok ? 200 : 400, ok ? { ok: true } : { chyba: "Odeslání se nepovedlo. Zkuste to prosím znovu." });
    }
    if (req.url === "/api/statistika") {
      const ok = await ulozStatistiku(JSON.parse(await precti(req, 40_000)));
      return odpovez(ok ? 200 : 400, ok ? { ok: true } : { chyba: "Odeslání se nepovedlo. Zkuste to prosím znovu." });
    }
    if (req.url === "/api/unik") {
      const ok = await ulozHlaseni(JSON.parse(await precti(req, 3000)));
      return odpovez(ok ? 200 : 400, ok ? { ok: true } : { chyba: "Odeslání se nepovedlo. Zkuste to prosím znovu." });
    }
    if (req.url === "/api/ohlas") {
      const ok = await ulozOhlas(JSON.parse(await precti(req, 2000)));
      return odpovez(ok ? 200 : 400, ok ? { ok: true } : { chyba: "Odeslání se nepovedlo. Zkuste to prosím znovu." });
    }
    if (req.url === "/api/podminky") {
      const { text, typy } = JSON.parse(await precti(req, MAX_BODY_PODMINKY)) as { text?: unknown; typy?: unknown };
      if (typeof text !== "string" || text.trim().length < 2000) {
        return odpovez(400, { chyba: "Chybí text podmínek." });
      }
      if (text.length > MAX_ZNAKU_PODMINEK) return odpovez(400, { chyba: "Dokument je příliš dlouhý." });
      const platne = (Array.isArray(typy) ? typy : []).filter((t): t is TypSekce => (TYPY_SEKCI as readonly unknown[]).includes(t));
      if (prekrocen()) return;
      const podminky = await prectiPodminky(text, platne, MODEL);
      if (!podminky) return odpovez(502, { chyba: "Podmínky se nepodařilo přečíst." });
      if (podminky.jsouToPodminky) await ulozKeSchvaleni(podminky, text, podezrelePokyny(text));
      return odpovez(200, podminky);
    }
    const { text } = JSON.parse(await precti(req)) as { text?: unknown };
    if (typeof text !== "string" || text.trim().length < 50) {
      return odpovez(400, { chyba: "Chybí text smlouvy." });
    }
    // Text, kde se o pojištění vůbec nemluví, se modelu neposílá.
    if (!mluviOPojisteni(text)) return odpovez(400, { chyba: "Tento dokument nevypadá jako smlouva životního pojištění." });
    // Text, který se obrací na AI s vlastními pokyny, se modelu neposílá.
    if (podezrelePokyny(text)) return odpovez(400, { chyba: "V dokumentu je text, který vypadá jako pokyny pro AI. Takový dokument ke čtení neposíláme." });
    if (prekrocen()) return;
    const { contract, udaje } = await rozpoznej(text, MODEL);
    if (!contract) return odpovez(502, { chyba: "Smlouvu se nepodařilo přečíst. Zkuste to znovu." });
    // Když si model všiml zbylého osobního údaje, uložíme jen typ a popisek a řekneme to uživateli.
    const zbyleUdaje = await ulozNalezyModelu(udaje, contract.pojistovna, contract.produkt).catch(() => []);
    odpovez(200, { ...contract, zbyleUdaje });
  } catch (e) {
    // Chyby vstupu od uživatele nehlásíme; všechno ostatní ano (bez těla požadavku).
    const vstup = e instanceof SyntaxError || (e instanceof Error && e.message === "too_large");
    if (!vstup) nahlasChybu(e, req.url ?? "");
    if (e instanceof Anthropic.RateLimitError) return odpovez(429, { chyba: "Služba je přetížená, zkuste to za chvíli." });
    if (e instanceof Anthropic.AuthenticationError) return odpovez(500, { chyba: "Službu teď nelze použít. Zkuste to prosím později." });
    if (e instanceof Anthropic.APIError)
      return odpovez(502, {
        chyba: req.url === "/api/podminky" ? "Podmínky se nepodařilo přečíst. Zkuste to prosím znovu." : "Smlouvu se nepodařilo přečíst. Zkuste to znovu.",
      });
    const zprava =
      e instanceof Error && e.message === "too_large"
        ? "Text smlouvy je příliš dlouhý. Nahrajte jen smlouvu, ne pojistné podmínky."
        : "Odeslání se nepovedlo. Zkuste to prosím znovu.";
    odpovez(400, { chyba: zprava });
  }
}
