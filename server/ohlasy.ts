/**
 * Ukládání ohlasů z posledního kroku. Odpověď, jestli kontrola pomohla, a zájem o další kontroly se
 * ukládají bez jakéhokoli identifikátoru uživatele i smlouvy. E-mail se
 * ukládá do zvláštního souboru, jen s tématy, o která měl člověk zájem.
 */
import { CHYBELO, jeEmail, TEMATA, type Tema } from "../src/jadro/ohlas-data";
import { type Druh, uloz } from "./sklad";

const pripis = (druh: Druh, zaznam: object) => uloz(druh, [{ den: new Date().toISOString().slice(0, 10), ...zaznam }]);

/** Vrátí false, když požadavek nedává smysl. */
export async function ulozOhlas(telo: unknown): Promise<boolean> {
  const t = (telo ?? {}) as { typ?: unknown; pomohlo?: unknown; misto?: unknown; duvod?: unknown; temata?: unknown; email?: unknown };

  if (t.typ === "hodnoceni") {
    if (typeof t.pomohlo !== "boolean") return false;
    // `misto` je předchozí odpověď, kterou tento záznam nahrazuje (uživatel si to rozmyslel).
    await pripis("hodnoceni", { pomohlo: t.pomohlo, ...(typeof t.misto === "boolean" ? { misto: t.misto } : {}) });
    return true;
  }
  if (t.typ === "chybelo") {
    if (typeof t.duvod !== "string" || !Object.hasOwn(CHYBELO, t.duvod)) return false;
    await pripis("hodnoceni", { chybelo: t.duvod });
    return true;
  }
  if (t.typ === "zajem") {
    const temata = (Array.isArray(t.temata) ? t.temata : []).filter((x): x is Tema => typeof x === "string" && Object.hasOwn(TEMATA, x));
    const email = typeof t.email === "string" && jeEmail(t.email.trim()) ? t.email.trim() : null;
    if (!temata.length && !email) return false;
    if (temata.length) await pripis("zajem", { temata });
    if (email) await pripis("email", { email, temata });
    return true;
  }
  return false;
}
