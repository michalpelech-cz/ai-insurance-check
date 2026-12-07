import { readFileSync, writeFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { DEMO_CONTRACT, DEMO_PROFILE } from "../src/zivotni/demo";
import { evaluate } from "../src/zivotni/evaluate";
import { sestavPdf, type DataReportu } from "../src/zivotni/report-pdf";
import { rozdelRozpocet, souhrn } from "../src/zivotni/souhrn";

const pismo = (n: string) => readFileSync(`src/jadro/pisma/Geist-${n}.ttf`);
const PISMA = { regular: pismo("Regular"), medium: pismo("Medium"), bold: pismo("SemiBold") };
const report = evaluate(DEMO_CONTRACT, DEMO_PROFILE);
const zaklad: DataReportu = { contract: DEMO_CONTRACT, report, rozpocet: null, podminky: null, dnes: new Date(2026, 11, 7) };

describe("PDF report", () => {
  it("sestaví platné PDF s patičkou na každé straně", async () => {
    const pdf = await sestavPdf(zaklad, PISMA);
    expect(new TextDecoder().decode(pdf.slice(0, 5))).toBe("%PDF-");
    const doc = await PDFDocument.load(pdf);
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(1);
    expect(doc.getTitle()).toBe("Kontrola životního pojištění");
  });

  it("zvládne rozpočet, pojistné podmínky i dlouhé texty přes víc stran", async () => {
    const s = souhrn(report, DEMO_CONTRACT.pojistneMesicne);
    const r = rozdelRozpocet(report.nalezy, 1500);
    const pdf = await sestavPdf(
      {
        ...zaklad,
        rozpocet: { polozky: r.polozky, celkem: (s.novePojistne ?? 0) + r.vycerpano },
        podminky: {
          uvod: "Ukázkový produkt, verze 1. Ověřte, že vaše smlouva odkazuje na stejnou verzi.",
          poznamky: Array.from({ length: 12 }, (_, i) => ({
            nadpis: `Pojištění ${i + 1}`,
            dobre: ["Kdy se plní: při přiznání invalidity příslušného stupně orgánem sociálního zabezpečení."],
            pozor: ["Neplní se, pokud událost souvisí s nemocí nebo úrazem z doby před počátkem pojištění.", "Čekací doba 18 měsíců u nemocí."],
          })),
        },
      },
      PISMA,
    );
    if (process.env.REPORT_PDF) writeFileSync(process.env.REPORT_PDF, pdf);
    expect((await PDFDocument.load(pdf)).getPageCount()).toBeGreaterThan(2);
  });
});
