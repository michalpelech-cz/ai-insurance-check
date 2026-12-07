/**
 * Úložiště záznamů, které server sbírá: statistiky, ohlasy, e-maily, hlášení
 * o chybách anonymizace a přehledy pojistných podmínek ke schválení.
 *
 * S proměnnou DATABASE_URL se zapisuje do Postgresu, bez ní do souborů ve
 * složce data/ (pro vývoj na vlastním počítači). Záznamy nemají pořadové
 * číslo ani čas uložení, aby se podle nich nedaly spojit dva různé záznamy
 * od jednoho člověka (například statistika a e-mail).
 */
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import pg from "pg";

export const DRUHY = ["statistika", "hodnoceni", "zajem", "email", "unik", "podminky"] as const;
export type Druh = (typeof DRUHY)[number];

const SOUBORY: Record<Exclude<Druh, "podminky">, string> = {
  statistika: join(process.env.STATISTIKY || "data/statistiky", "kontroly.jsonl"),
  hodnoceni: join(process.env.OHLASY || "data/ohlasy", "hodnoceni.jsonl"),
  zajem: join(process.env.OHLASY || "data/ohlasy", "zajem.jsonl"),
  email: join(process.env.OHLASY || "data/ohlasy", "emaily.jsonl"),
  unik: join(process.env.UNIKY || "data/uniky", "hlaseni.jsonl"),
};
const SLOZKA_PODMINEK = process.env.PODMINKY_KE_SCHVALENI || "data/ke-schvaleni";

const URL_DB = process.env.DATABASE_URL;
let pripraveno: Promise<pg.Pool> | null = null;

function databaze(): Promise<pg.Pool> {
  pripraveno ??= (async () => {
    const pool = new pg.Pool({ connectionString: URL_DB, max: 5 });
    await pool.query(`
      create table if not exists zaznamy (
        id uuid primary key default gen_random_uuid(),
        druh text not null,
        klic text,
        data jsonb not null,
        unique (druh, klic)
      );
      create index if not exists zaznamy_druh on zaznamy (druh);`);
    return pool;
  })();
  // Když se připojení nepovede, zkusí se to při dalším zápisu znovu.
  pripraveno.catch(() => (pripraveno = null));
  return pripraveno;
}

export const sDatabazi = () => Boolean(URL_DB);

/**
 * Uloží záznamy. `klic` zabrání dvojímu uložení téhož (používá se u přehledů
 * podmínek: stejný dokument nahraný dvakrát se uloží jednou).
 */
export async function uloz(druh: Druh, zaznamy: object[], klic?: string): Promise<void> {
  if (!zaznamy.length) return;
  if (URL_DB) {
    const db = await databaze();
    for (const z of zaznamy) {
      await db.query("insert into zaznamy (druh, klic, data) values ($1, $2, $3) on conflict (druh, klic) do nothing", [
        druh,
        klic ?? null,
        JSON.stringify(z),
      ]);
    }
    return;
  }
  if (druh === "podminky") {
    await mkdir(SLOZKA_PODMINEK, { recursive: true });
    await writeFile(join(SLOZKA_PODMINEK, `${klic ?? Date.now()}.json`), JSON.stringify(zaznamy[0], null, 2));
    return;
  }
  const soubor = SOUBORY[druh];
  await mkdir(dirname(soubor), { recursive: true });
  await appendFile(soubor, zaznamy.map((z) => `${JSON.stringify(z)}\n`).join(""));
}

/** Všechny záznamy daného druhu (pro přehledy a export). Přehledy podmínek ze souborů nečte. */
export async function nacti<T = Record<string, unknown>>(druh: Druh): Promise<T[]> {
  if (URL_DB) {
    const db = await databaze();
    return (await db.query("select data from zaznamy where druh = $1", [druh])).rows.map((r) => r.data as T);
  }
  if (druh === "podminky") return [];
  const text = await readFile(SOUBORY[druh], "utf8").catch(() => "");
  return text.split("\n").filter(Boolean).map((r) => JSON.parse(r) as T);
}

/** Smaže e-mail na žádost člověka. Vrací počet smazaných záznamů. */
export async function smazEmail(email: string): Promise<number> {
  const hledany = email.trim().toLowerCase();
  if (URL_DB) {
    const db = await databaze();
    return (await db.query("delete from zaznamy where druh = 'email' and lower(data->>'email') = $1", [hledany])).rowCount ?? 0;
  }
  const vse = await nacti<{ email?: string }>("email");
  const zbytek = vse.filter((z) => z.email?.toLowerCase() !== hledany);
  if (zbytek.length !== vse.length) await writeFile(SOUBORY.email, zbytek.map((z) => `${JSON.stringify(z)}\n`).join(""));
  return vse.length - zbytek.length;
}

const SOUBOR_KROKU = join(process.env.MERENI || "data/mereni", "kroky.json");
/** Zápisy do souboru jdou po jednom, aby se dva současné nepřepsaly. */
let fronta: Promise<unknown> = Promise.resolve();
const zeSouboru = async (): Promise<Record<string, number>> =>
  JSON.parse(await readFile(SOUBOR_KROKU, "utf8").catch(() => "{}")) as Record<string, number>;

/** Přičte jedničku k dennímu součtu kroku. */
export async function prictiKrok(den: string, krok: string): Promise<void> {
  const klic = `${den}|${krok}`;
  if (URL_DB) {
    const db = await databaze();
    await db.query(
      `insert into zaznamy (druh, klic, data) values ('krok', $1, $2)
       on conflict (druh, klic) do update
       set data = jsonb_set(zaznamy.data, '{pocet}', to_jsonb((zaznamy.data->>'pocet')::int + 1))`,
      [klic, JSON.stringify({ den, krok, pocet: 1 })],
    );
    return;
  }
  const zapis = fronta.then(async () => {
    const vse = await zeSouboru();
    vse[klic] = (vse[klic] ?? 0) + 1;
    await mkdir(dirname(SOUBOR_KROKU), { recursive: true });
    await writeFile(SOUBOR_KROKU, JSON.stringify(vse, null, 2));
  });
  fronta = zapis.catch(() => {});
  await zapis;
}

/** Denní součty kroků. */
export async function nactiKroky(): Promise<{ den: string; krok: string; pocet: number }[]> {
  if (URL_DB) {
    const db = await databaze();
    return (await db.query("select data from zaznamy where druh = 'krok'")).rows.map((r) => r.data);
  }
  return Object.entries(await zeSouboru()).map(([klic, pocet]) => {
    const [den, krok] = klic.split("|");
    return { den, krok, pocet };
  });
}

export async function zavri(): Promise<void> {
  if (pripraveno) await (await pripraveno).end();
}
