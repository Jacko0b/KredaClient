/**
 * Moje zaznaczenie: identyfikatory elementów i to, gdzie je widać, gdy właśnie je przenoszę. Miejsca bierze zawsze
 * z `Elementy`, więc ramka idzie za zmianami innych osób i za cofaniem.
 */
import type { Elementy } from "./elementy";
import { nachodza, otoczenie, powieksz, suma, type Obrys, type Punkt } from "./geometria";
import { narysujRamke, ODSTEP_RAMKI, ZASIEG_RAMKI } from "./ramkaZaznaczenia";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import type { Uklad } from "./widok";

/** `odswiez` rysuje od nowa podany obszar tablicy, a `dlugoscNaTablicy` zamienia piksele ekranu na długość na niej. */
export function utworzZaznaczenie(
  elementy: Elementy,
  odswiez: (obszar: Obrys) => void,
  dlugoscNaTablicy: (piksele: number) => number,
) {
  let zaznaczone = new Set<string>();
  let przenoszone = new Map<string, ElementTablicy>();
  /** Wspólny obrys zaznaczonych elementów, wokół którego stoi ramka. */
  let obrys: Obrys | null = null;

  function obrysElementu(id: string): Obrys | undefined {
    const przenoszony = przenoszone.get(id);
    return przenoszony ? rodzajElementu(przenoszony).obrys(przenoszony) : elementy.znajdz(id)?.obrys;
  }

  /** Do wywołania po każdej zmianie zaznaczenia lub miejsca elementów. */
  function przestawRamke() {
    const poprzedni = obrys;
    const obrysy = [...zaznaczone].flatMap((id) => obrysElementu(id) ?? []);
    obrys = obrysy.length > 0 ? obrysy.reduce(suma) : null;
    for (const miejsce of [poprzedni, obrys]) {
      if (miejsce) odswiez(powieksz(miejsce, dlugoscNaTablicy(ZASIEG_RAMKI)));
    }
  }

  return {
    puste: () => zaznaczone.size === 0,
    /** Zaznaczone elementy tam, gdzie są na tablicy, nawet jeśli właśnie je przenoszę. */
    elementy: () => [...zaznaczone].flatMap((id) => elementy.znajdz(id)?.element ?? []),
    /** Zastępuje całe zaznaczenie. */
    zaznacz(identyfikatory: string[]) {
      zaznaczone = new Set(identyfikatory);
      przestawRamke();
    },
    przenoszone: () => [...przenoszone.values()],
    /** Pokazuje zaznaczone elementy w innym miejscu, dopóki pusta lista nie odda im prawdziwego. */
    przenies(przeniesione: ElementTablicy[]) {
      przenoszone = new Map(przeniesione.map((element) => [element.id, element]));
      przestawRamke();
    },
    /** Do wywołania po każdej zmianie `Elementy`. Usunięte elementy przestają być zaznaczone. */
    nadaz() {
      for (const id of zaznaczone) {
        if (elementy.znajdz(id)) continue;
        zaznaczone.delete(id);
        przenoszone.delete(id);
      }
      przestawRamke();
    },
    /** Czy punkt leży w ramce. */
    obejmuje: (punkt: Punkt) =>
      obrys !== null && nachodza(obrys, otoczenie(punkt, dlugoscNaTablicy(ODSTEP_RAMKI))),
    narysujRamke(ctx: CanvasRenderingContext2D, obszar: Obrys, uklad: Uklad) {
      if (obrys) narysujRamke(ctx, obrys, obszar, uklad, devicePixelRatio);
    },
  };
}
