/**
 * Moje zaznaczenie: identyfikatory elementów i to, gdzie je widać, gdy właśnie je przenoszę. Miejsca bierze zawsze
 * z `Elementy`, więc ramka idzie za zmianami innych osób i za cofaniem.
 */
import type { Elementy } from "./elementy";
import { nachodza, otoczenie, powieksz, suma, tenSamObrys, type Obrys, type Punkt } from "./geometria";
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

  function wspolnyObrys(): Obrys | null {
    const obrysy = [...zaznaczone].flatMap((id) => obrysElementu(id) ?? []);
    return obrysy.length > 0 ? obrysy.reduce(suma) : null;
  }

  /** Do wywołania po każdej zmianie zaznaczenia lub tego, co przenoszę. */
  function przestawRamke() {
    const poprzedni = obrys;
    obrys = wspolnyObrys();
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
      const usuniete = [...zaznaczone].filter((id) => !elementy.znajdz(id));
      for (const id of usuniete) {
        zaznaczone.delete(id);
        przenoszone.delete(id);
      }
      // Większość zmian dotyczy innych elementów, a odświeżanie dużej ramki kosztuje.
      if (usuniete.length > 0 || !tenSamObrys(obrys, wspolnyObrys())) przestawRamke();
    },
    /** Czy punkt leży w ramce. */
    obejmuje: (punkt: Punkt) =>
      obrys !== null && nachodza(obrys, otoczenie(punkt, dlugoscNaTablicy(ODSTEP_RAMKI))),
    narysujRamke(ctx: CanvasRenderingContext2D, obszar: Obrys, uklad: Uklad) {
      if (obrys) narysujRamke(ctx, obrys, obszar, uklad, devicePixelRatio);
    },
  };
}
