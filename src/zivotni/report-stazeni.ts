import regular from "../jadro/pisma/Geist-Regular.ttf?url";
import medium from "../jadro/pisma/Geist-Medium.ttf?url";
import bold from "../jadro/pisma/Geist-SemiBold.ttf?url";
import type { DataReportu } from "./report-pdf";

/**
 * Sestaví PDF v prohlížeči a nabídne ho ke stažení. Knihovna i písma se
 * načtou až při prvním kliknutí (ze stejného serveru jako aplikace), data
 * reportu prohlížeč neopouštějí.
 */
export async function stahniReport(data: DataReportu): Promise<void> {
  const nacti = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error("font");
    return res.arrayBuffer();
  };
  const [{ sestavPdf }, r, m, b] = await Promise.all([import("./report-pdf"), nacti(regular), nacti(medium), nacti(bold)]);
  const pdf = await sestavPdf(data, { regular: r, medium: m, bold: b });
  const d = data.dnes;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([pdf as BlobPart], { type: "application/pdf" }));
  a.download = `kontrola-pojisteni-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
