/**
 * Malý server, který přepošle anonymizovaný text smlouvy modelu a vrátí
 * strukturovaná data. Text neukládá ani nezapisuje do logu.
 */
import { createServer } from "node:http";
import Anthropic from "@anthropic-ai/sdk";
import { rozpoznej, VYCHOZI_MODEL } from "./extract";

const PORT = Number(process.env.PORT ?? 8787);
const MAX_BODY = 300_000;
const MODEL = process.env.MODEL || VYCHOZI_MODEL;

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
    const { contract } = await rozpoznej(text, MODEL);
    if (!contract) return odpovez(502, { chyba: "Smlouvu se nepodařilo rozpoznat." });
    odpovez(200, contract);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return odpovez(429, { chyba: "Služba je přetížená, zkuste to za chvíli." });
    if (e instanceof Anthropic.AuthenticationError) return odpovez(500, { chyba: "Server nemá platný API klíč." });
    if (e instanceof Anthropic.APIError) return odpovez(502, { chyba: "Rozpoznání selhalo." });
    const zprava = e instanceof Error && e.message === "too_large" ? "Text je příliš dlouhý." : "Neplatný požadavek.";
    odpovez(400, { chyba: zprava });
  }
}).listen(PORT, () => console.log(`API běží na http://localhost:${PORT}, model ${MODEL}`));
