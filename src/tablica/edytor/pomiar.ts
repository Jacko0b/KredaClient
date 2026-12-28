/** Mierzy tekst: ile zajmuje miejsca, gdzie w nim stoi karetka i w którą literę trafiono. Miejsca liczy od lewego górnego rogu. */
import type { Punkt } from "../geometria";
import { najwiekszyRozmiar, podzielNaWiersze, szerokoscTekstu, ustawPismo, WYSOKOSC_WIERSZA } from "../pismo";
import type { Fragment, Tekst } from "../rodzaje/tekst";

let kontekst: CanvasRenderingContext2D | undefined;

/** Jeden na cały edytor, bo każde naciśnięcie klawisza mierzy kilka razy. */
function pismo(): CanvasRenderingContext2D {
  if (!kontekst) {
    kontekst = document.createElement("canvas").getContext("2d")!;
    ustawPismo(kontekst);
  }
  return kontekst;
}

export function zmierz(fragmenty: Fragment[]): Pick<Tekst, "szerokosc" | "wysokosc"> {
  const ctx = pismo();
  const wiersze = podzielNaWiersze(fragmenty);
  const szerokosci = wiersze.map((wiersz) => wiersz.reduce((suma, czesc) => suma + szerokoscTekstu(ctx, czesc), 0));
  const wysokosc = wiersze.reduce((suma, wiersz) => suma + najwiekszyRozmiar(wiersz) * WYSOKOSC_WIERSZA, 0);
  return { szerokosc: Math.max(1, Math.ceil(Math.max(...szerokosci))), wysokosc: Math.ceil(wysokosc) };
}

/** Górny koniec karetki, która stoi przed znakiem o numerze `pozycja`. */
export function miejsceKaretki(tekst: string, pozycja: number, rozmiar: number): Punkt {
  const wiersze = tekst.slice(0, pozycja).split("\n");
  return {
    x: szerokoscTekstu(pismo(), { tekst: wiersze[wiersze.length - 1], rozmiar }),
    y: (wiersze.length - 1) * rozmiar * WYSOKOSC_WIERSZA,
  };
}

/** Pozycja karetki najbliżej podanego miejsca. */
export function pozycjaKaretki(tekst: string, { x, y }: Punkt, rozmiar: number): number {
  const wiersze = tekst.split("\n");
  const numer = Math.min(wiersze.length - 1, Math.max(0, Math.floor(y / (rozmiar * WYSOKOSC_WIERSZA))));
  const poczatekWiersza = wiersze.slice(0, numer).reduce((suma, wiersz) => suma + wiersz.length + 1, 0);
  return poczatekWiersza + pozycjaWWierszu(wiersze[numer], x, rozmiar);
}

/** Miejsc szuka połowieniem, bo wiersz bywa bardzo długi, a szerokość początku rośnie z każdym znakiem. */
function pozycjaWWierszu(wiersz: string, x: number, rozmiar: number): number {
  const ctx = pismo();
  const szerokoscDo = (pozycja: number) => szerokoscTekstu(ctx, { tekst: wiersz.slice(0, pozycja), rozmiar });
  // Znak widoczny na ekranie to czasem kilka znaków Unicode, np. emoji z kolorem skóry.
  const pozycje = [...new Intl.Segmenter().segment(wiersz)].map(({ index }) => index).concat(wiersz.length);
  let [od, cel] = [0, pozycje.length - 1];
  while (od < cel) {
    const srodek = Math.ceil((od + cel) / 2);
    if ((szerokoscDo(pozycje[srodek - 1]) + szerokoscDo(pozycje[srodek])) / 2 <= x) od = srodek;
    else cel = srodek - 1;
  }
  return pozycje[od];
}
