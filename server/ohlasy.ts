/**
 * Ukládání ohlasů z posledního kroku. Hodnocení a zájem o další kontroly se
 * ukládají bez jakéhokoli identifikátoru uživatele i smlouvy. E-mail se
 * ukládá do zvláštního souboru, jen s tématy, o která měl člověk zájem.
 */
import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { jeEmail, TEMATA, type Tema } from "../src/jadro/ohlas-data";

const SLOZKA = process.env.OHLASY || "data/ohlasy";

async function pripis(soubor: string, zaznam: object) {
  await mkdir(SLOZKA, { recursive: true });
  await appendFile(join(SLOZKA, soubor), `${JSON.stringify({ den: new Date().toISOString().slice(0, 10), ...zaznam })}\n`);
}

/** Vrátí false, když požadavek nedává smysl. */
export async function ulozOhlas(telo: unknown): Promise<boolean> {
  const t = (telo ?? {}) as { typ?: unknown; hodnota?: unknown; misto?: unknown; temata?: unknown; email?: unknown };
  const znamka = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x) && x >= 1 && x <= 5;

  if (t.typ === "hodnoceni") {
    if (!znamka(t.hodnota)) return false;
    // `misto` je předchozí známka, kterou tento záznam nahrazuje (uživatel si to rozmyslel).
    await pripis("hodnoceni.jsonl", { hodnota: t.hodnota, ...(znamka(t.misto) ? { misto: t.misto } : {}) });
    return true;
  }
  if (t.typ === "zajem") {
    const temata = (Array.isArray(t.temata) ? t.temata : []).filter((x): x is Tema => typeof x === "string" && x in TEMATA);
    const email = typeof t.email === "string" && jeEmail(t.email.trim()) ? t.email.trim() : null;
    if (!temata.length && !email) return false;
    if (temata.length) await pripis("zajem.jsonl", { temata });
    if (email) await pripis("emaily.jsonl", { email, temata });
    return true;
  }
  return false;
}
