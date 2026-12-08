import type { Person } from "./schema";

/** Popisek osoby pod jejím označením: role a věk. */
export const kdoJe = (o: Person) => `${o.role === "dite" ? "dítě" : "dospělý"}${o.vek !== null ? `, ${o.vek} let` : ""}`;
