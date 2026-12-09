/** Z čeho vznikl sdílecí obrázek článku. Když se nadpis nebo štítek změní, test připomene obrázek přegenerovat (npm run og). */
export const otiskObrazku = (c: { h1: string; karta: { stitek: string } }) => `${c.karta.stitek} | ${c.h1}`;
