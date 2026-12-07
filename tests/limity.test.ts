import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import { povol } from "../server/limity";

const req = (ip: string) => ({ headers: {}, socket: { remoteAddress: ip } }) as unknown as IncomingMessage;
const HODINA = 3_600_000;

describe("limit požadavků", () => {
  it("pustí tři smlouvy za hodinu z jedné adresy, čtvrtou ne", () => {
    for (let i = 0; i < 3; i++) expect(povol(req("1.1.1.1"), "extract", 1000 + i).ok).toBe(true);
    expect(povol(req("1.1.1.1"), "extract", 2000)).toMatchObject({ ok: false, kod: 429 });
    // Jiná adresa má vlastní limit.
    expect(povol(req("2.2.2.2"), "extract", 2000).ok).toBe(true);
    // Po hodině se limit uvolní.
    expect(povol(req("1.1.1.1"), "extract", 2000 + HODINA).ok).toBe(true);
  });

  it("drží denní limit na adresu", () => {
    let pusteno = 0;
    for (let h = 0; h < 10; h++) for (let i = 0; i < 6; i++) if (povol(req("3.3.3.3"), "extract", 10 * HODINA * 24 + h * HODINA + i).ok) pusteno++;
    expect(pusteno).toBe(10);
  });

  it("drobné požadavky mají volnější limit", () => {
    for (let i = 0; i < 60; i++) expect(povol(req("4.4.4.4"), "drobne", i).ok).toBe(true);
    expect(povol(req("4.4.4.4"), "drobne", 100).ok).toBe(false);
  });
});
