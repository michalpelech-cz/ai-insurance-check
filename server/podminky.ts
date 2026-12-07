/**
 * Čtení pojistných podmínek modelem. Podmínky jsou obecný dokument bez
 * osobních údajů; text se nikam neukládá ani nezapisuje do logu.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { PodminkySchema, type Podminky, type TypSekce } from "../src/zivotni/podminky";
import { SE_ZALOHOU, VYCHOZI_MODEL } from "./extract";

const client = new Anthropic();

const SYSTEM = `Jsi nástroj na čtení pojistných podmínek českého životního pojištění. Dostaneš text podmínek a seznam druhů pojištění, které má klient sjednané. Vypiš, co klient potřebuje vědět, než nastane pojistná událost.

Pravidla:
- Když dokument nejsou pojistné podmínky životního pojištění, dej jsouToPodminky false a ostatní pole nech prázdná.
- Vyplň sekci jen pro druhy pojištění ze seznamu. Každý druh nejvýše jednou.
- Piš jen to, co v textu skutečně je. Nic nedomýšlej a neodhaduj; co podmínky neuvádějí, je null nebo prázdný seznam.
- Každý údaj napiš jednou krátkou větou běžnou češtinou a na konec dej do závorky odkaz na článek nebo odstavec, ze kterého pochází.
- Do omezeni dej výluky a omezení, které klienta nejspíš překvapí: duševní onemocnění, alkohol a návykové látky, rizikové sporty, následky dřívějších onemocnění a úrazů, krácení plnění, pracovní úrazy, těhotenství, zkrácení doby plnění pojišťovnou.
- Do obecne dej výluky platné pro všechna pojištění (sebevražda, válka a terorismus, řízení bez oprávnění, úmyslné jednání). Nejvýše osm položek, nejdůležitější první.
- kombinovanePojisteni je pojištění, které plní při smrti i při invaliditě nebo závažném onemocnění.
- Nevracej žádné osobní údaje, i kdyby v textu byly.`;

const NAZVY: Record<TypSekce, string> = {
  invalidita: "invalidita",
  kombinovanePojisteni: "kombinované pojištění smrti a invalidity",
  zavaznaOnemocneni: "závažná onemocnění",
  pracovniNeschopnost: "pracovní neschopnost",
  trvaleNasledkyUrazu: "trvalé následky úrazu",
  denniOdskodne: "denní odškodné za dobu léčení úrazu",
};

export async function prectiPodminky(
  text: string,
  typy: TypSekce[],
  model = VYCHOZI_MODEL,
): Promise<Podminky | null> {
  const seznam = typy.map((t) => `${t} (${NAZVY[t]})`).join(", ");
  const response = await client.beta.messages.parse({
    model,
    max_tokens: 8000,
    ...(SE_ZALOHOU.test(model)
      ? { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const }
      : {}),
    system: SYSTEM,
    messages: [{ role: "user", content: `Sjednané druhy pojištění: ${seznam || "žádné z hodnocených"}\n\nText podmínek:\n\n${text}` }],
    output_config: { effort: "medium", format: betaZodOutputFormat(PodminkySchema) },
  });
  return response.stop_reason !== "refusal" && response.parsed_output ? response.parsed_output : null;
}
