/** Kolory kilku kształtów naraz: jakie mają zaznaczone kształty i co zmienić, żeby panel nadał im nowe. */
import type { MojaZmiana } from "./elementy";
import type { ElementTablicy } from "./rodzaje";
import type { Czesci } from "./rodzaje/ksztalt";

/** Nowe kolory części kształtu na podstawie dotychczasowych. */
export type ZmianaCzesci = (czesci: Czesci) => Czesci;

/** Każde połączenie kolorów raz, w kolejności elementów. Inne rodzaje pomija. */
export function rozneCzesci(elementy: ElementTablicy[]): Czesci[] {
  const rozne = new Map<string, Czesci>();
  for (const element of elementy) {
    if (element.rodzaj !== "ksztalt") continue;
    const czesci = { kolor: element.kolor, wypelnienie: element.wypelnienie };
    rozne.set(JSON.stringify(czesci), czesci);
  }
  return [...rozne.values()];
}

/** Bez innych rodzajów i bez kształtów, w których nic by się nie zmieniło. */
export function zmianyKsztaltow(elementy: ElementTablicy[], zmiana: ZmianaCzesci): MojaZmiana[] {
  return elementy.flatMap((element) => {
    if (element.rodzaj !== "ksztalt") return [];
    const { kolor, wypelnienie } = zmiana(element);
    if (kolor === element.kolor && wypelnienie === element.wypelnienie) return [];
    return [{ operacja: "zmien", element: { ...element, kolor, wypelnienie } }];
  });
}
