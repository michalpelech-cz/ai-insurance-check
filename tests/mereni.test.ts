import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

process.env.MERENI = mkdtempSync(join(tmpdir(), "mereni-"));
delete process.env.DATABASE_URL;
const { dnes, ulozKrok } = await import("../server/mereni");
const { nactiKroky } = await import("../server/sklad");

describe("počítadlo kroků", () => {
  it("přijme jen známé kroky", async () => {
    expect(await ulozKrok({ krok: "uvod" })).toBe(true);
    expect(await ulozKrok({ krok: "cokoli" })).toBe(false);
    expect(await ulozKrok({ krok: "constructor" })).toBe(false);
    expect(await ulozKrok(null)).toBe(false);
  });

  it("sčítá po dnech a krocích a neztratí současné zápisy", async () => {
    await Promise.all(Array.from({ length: 20 }, () => ulozKrok({ krok: "nahrani" })));
    const vse = await nactiKroky();
    expect(vse.find((z) => z.krok === "nahrani")).toEqual({ den: dnes(), krok: "nahrani", pocet: 20 });
    expect(vse.find((z) => z.krok === "uvod")?.pocet).toBe(1);
    // Záznam nese jen den, krok a počet.
    expect(Object.keys(vse[0]).sort()).toEqual(["den", "krok", "pocet"]);
  });

  it("den počítá v českém čase", () => {
    expect(dnes(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
});
