/**
 * Malý server, který přepošle anonymizovaný text smlouvy modelu a vrátí
 * strukturovaná data. Text neukládá ani nezapisuje do logu.
 */
import { createServer } from "node:http";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ContractSchema } from "../src/schema";

const PORT = Number(process.env.PORT ?? 8787);
const MAX_BODY = 300_000;
const client = new Anthropic();

const SYSTEM = `Jsi nástroj na čtení českých smluv životního pojištění. Dostaneš text smlouvy, ze kterého byly odstraněny osobní údaje. Převeď ho do zadané struktury.

Pravidla:
- Osoby označ "Pojištěný 1", "Pojištěný 2" atd. v pořadí ze smlouvy. Nikdy nevracej jména ani jiné osobní údaje, i kdyby v textu zůstaly.
- Věk a pohlaví vezmi ze značek [Osoba: ...]. Osoba mladší 18 let je dítě.
- Značka [Osoba: ...] se může opakovat, když je pojistník zároveň pojištěným. Osoby počítej podle nadpisů "Pojištěný č. N".
- Jména jsou nahrazena značkami [OSOBA 1], [OSOBA 2]; řádky tabulek s touto značkou patří dané osobě. Věk může být i ve značce [Osoba (popisek): věk N let].
- Když smlouva uvádí pojistné jen za celou smlouvu a u jednotlivých pojištění je 0, dej u nich pojistneMesicne null.
- Každé sjednané pojištění uveď jednou, s částkou a měsíčním pojistným po slevě přesně podle smlouvy. Nic neodhaduj; chybějící údaj je null.
- Bezplatné bonusy a benefity bez pojistné částky vynech.
- Kombinované pojištění, které plní při smrti i při invaliditě, má kryjeSmrt true a vyplněné invaliditaStupne.
- Pojištění invalidity "II. a III. stupně" má invaliditaStupne [2,3], "I., II. a III. stupně" [1,2,3].
- Tabulky vývoje klesající pojistné částky nejsou samostatná pojištění, ignoruj je.`;

function precti(req: import("node:http").IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > MAX_BODY) reject(new Error("too_large"));
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

createServer(async (req, res) => {
  const odpovez = (kod: number, telo: unknown) => {
    res.writeHead(kod, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(telo));
  };
  if (req.method !== "POST" || req.url !== "/api/extract") return odpovez(404, { chyba: "not_found" });

  try {
    const { text } = JSON.parse(await precti(req)) as { text?: unknown };
    if (typeof text !== "string" || text.trim().length < 50) {
      return odpovez(400, { chyba: "Chybí text smlouvy." });
    }
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content: text }],
      output_config: { effort: "medium", format: betaZodOutputFormat(ContractSchema) },
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return odpovez(502, { chyba: "Smlouvu se nepodařilo rozpoznat." });
    }
    odpovez(200, response.parsed_output);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return odpovez(429, { chyba: "Služba je přetížená, zkuste to za chvíli." });
    if (e instanceof Anthropic.AuthenticationError) return odpovez(500, { chyba: "Server nemá platný API klíč." });
    if (e instanceof Anthropic.APIError) return odpovez(502, { chyba: "Rozpoznání selhalo." });
    const zprava = e instanceof Error && e.message === "too_large" ? "Text je příliš dlouhý." : "Neplatný požadavek.";
    odpovez(400, { chyba: zprava });
  }
}).listen(PORT, () => console.log(`API běží na http://localhost:${PORT}`));
