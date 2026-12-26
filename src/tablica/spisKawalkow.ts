/** Spis rzeczy według kawałków tablicy, przez które przechodzą. Dzięki niemu szukanie w obszarze nie przegląda wszystkich. */
import type { Obrys } from "./geometria";
import { kluczKawalka, zakresKawalkow, type NumerKawalka } from "./kawalki";

/** Rzecz w większej liczbie kawałków ma jeden wspólny wpis, tak samo jak na serwerze. */
const NAJWIECEJ_WPISOW = 64;
const WSZYSTKIE = "wszystkie";

export class SpisKawalkow<Rzecz> {
  private spis = new Map<string, Set<Rzecz>>();

  dodaj(rzecz: Rzecz, obrys: Obrys) {
    for (const klucz of klucze(obrys) ?? [WSZYSTKIE]) {
      const wKawalku = this.spis.get(klucz);
      if (wKawalku) wKawalku.add(rzecz);
      else this.spis.set(klucz, new Set([rzecz]));
    }
  }

  /** Obrys musi być ten sam, co przy dodawaniu. */
  usun(rzecz: Rzecz, obrys: Obrys) {
    for (const klucz of klucze(obrys) ?? [WSZYSTKIE]) {
      const wKawalku = this.spis.get(klucz);
      wKawalku?.delete(rzecz);
      if (wKawalku?.size === 0) this.spis.delete(klucz);
    }
  }

  /** Wszystko, co może leżeć w obszarze: rzeczy z jego kawałków i te największe. */
  wPoblizu(obszar: Obrys): Set<Rzecz> {
    const szukane = klucze(obszar);
    return this.zebrane(szukane ? [...szukane, WSZYSTKIE] : this.spis.keys());
  }

  /** Wszystko, co może leżeć poza podanymi kawałkami. */
  poza(kawalki: NumerKawalka[]): Set<Rzecz> {
    const pominiete = new Set(kawalki.map(kluczKawalka));
    return this.zebrane([...this.spis.keys()].filter((klucz) => !pominiete.has(klucz)));
  }

  private zebrane(klucze: Iterable<string>): Set<Rzecz> {
    const wynik = new Set<Rzecz>();
    for (const klucz of klucze) this.spis.get(klucz)?.forEach((rzecz) => wynik.add(rzecz));
    return wynik;
  }
}

/** Klucze kawałków, przez które przechodzi obszar, albo `null`, gdy jest ich za dużo, żeby je wyliczać. */
function klucze(obszar: Obrys): string[] | null {
  const { x0, y0, x1, y1 } = zakresKawalkow(obszar);
  if ((x1 - x0 + 1) * (y1 - y0 + 1) > NAJWIECEJ_WPISOW) return null;
  const wynik: string[] = [];
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) wynik.push(kluczKawalka({ x, y }));
  }
  return wynik;
}
