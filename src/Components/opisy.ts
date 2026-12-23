/** Napisy wspólne dla kilku ekranów: nazwy ról i zapis godziny. */
import type { Rola } from "../polaczenie/tablice";

export const NAZWY_ROL: Record<Rola, string> = { wlasciciel: "Właściciel", czlonek: "Członek" };
export const GODZINA = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" });
