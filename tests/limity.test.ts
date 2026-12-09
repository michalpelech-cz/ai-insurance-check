import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import { povol, volnoProSmlouvu } from "../server/limity";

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

describe("dotaz na volný limit", () => {
  it("řekne předem, že je limit vyčerpaný a za jak dlouho se uvolní, a nic nezapočítá", () => {
    const start = 100 * 24 * HODINA;
    expect(volnoProSmlouvu(req("7.7.7.7"), start)).toEqual({ volno: true, zaMinut: 0 });
    for (let i = 0; i < 3; i++) povol(req("7.7.7.7"), "extract", start + i * 60_000);
    // Nejstarší ze tří vypadne z hodinového okna 60 minut po svém odeslání.
    expect(volnoProSmlouvu(req("7.7.7.7"), start + 10 * 60_000)).toEqual({ volno: false, zaMinut: 50 });
    expect(volnoProSmlouvu(req("7.7.7.7"), start + HODINA)).toEqual({ volno: true, zaMinut: 0 });
    // Samotný dotaz limit nespotřebuje.
    expect(povol(req("7.7.7.7"), "extract", start + HODINA).ok).toBe(true);
  });
});

describe("adresa za proxy", () => {
  it("bere adresu od konce hlavičky, podvržený začátek ignoruje", async () => {
    const { vi } = await import("vitest");
    vi.resetModules();
    process.env.ZA_PROXY = "1";
    const { povol: zaProxy } = await import("../server/limity");
    delete process.env.ZA_PROXY;
    const pozadavek = (xff: string) => ({ headers: { "x-forwarded-for": xff }, socket: { remoteAddress: "10.0.0.1" } }) as unknown as IncomingMessage;
    // Útočník střídá vymyšlené adresy na začátku, proxy vždy připíše tu skutečnou.
    for (let i = 0; i < 3; i++) expect(zaProxy(pozadavek(`9.9.9.${i}, 5.5.5.5`), "extract", i).ok).toBe(true);
    expect(zaProxy(pozadavek("9.9.9.99, 5.5.5.5"), "extract", 10).ok).toBe(false);
    expect(zaProxy(pozadavek("6.6.6.6"), "extract", 10).ok).toBe(true);
  });

  it("s nastavenou hlavičkou bere adresu z ní, i když se X-Forwarded-For mění", async () => {
    const { vi } = await import("vitest");
    vi.resetModules();
    process.env.HLAVICKA_ADRESY = "X-Real-IP";
    process.env.ZA_PROXY = "2";
    const { povol: zHlavicky } = await import("../server/limity");
    delete process.env.HLAVICKA_ADRESY;
    delete process.env.ZA_PROXY;
    const pozadavek = (real: string, xff: string) =>
      ({ headers: { "x-real-ip": real, "x-forwarded-for": xff }, socket: { remoteAddress: "10.0.0.1" } }) as unknown as IncomingMessage;
    // Za Cloudflare a Railway jsou v X-Forwarded-For jen adresy proxy a ty se střídají.
    for (let i = 0; i < 3; i++) expect(zHlavicky(pozadavek("5.5.5.5", `172.70.0.${i}, 100.64.0.${i}`), "extract", i).ok).toBe(true);
    expect(zHlavicky(pozadavek("5.5.5.5", "172.70.0.9, 100.64.0.9"), "extract", 10).ok).toBe(false);
    expect(zHlavicky(pozadavek("6.6.6.6", "172.70.0.9, 100.64.0.9"), "extract", 10).ok).toBe(true);
  });
});
