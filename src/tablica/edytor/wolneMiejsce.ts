/** Część okna, w której widać pisany tekst: bez paneli i klawiatury telefonu. Wszystko w pikselach okna. */
import type { Obrys, Odcinek } from "../geometria";

/** Miejsca paneli, które potrafią zasłonić tekst. */
export interface Panele {
  pasekNarzedzi: Obrys;
  listaOsob: Obrys;
  /** W prawym dolnym rogu okna. */
  przyblizanie: Obrys;
}

const POD_NAGLOWKIEM = 80; // od góry okna
const OD_BRZEGU = 24; // także od klawiatury
const OD_PASKA = 16; // także od przycisków przybliżania
const POD_LISTA_OSOB = 8;

/** O ile przesunąć tablicę, żeby karetka znalazła się w wolnym miejscu najkrótszą drogą. `okno` to część nad klawiaturą. */
export function drogaDoWolnego(karetka: Obrys, okno: Obrys, { pasekNarzedzi, listaOsob, przyblizanie }: Panele): Odcinek {
  const pionowyPasek = pasekNarzedzi.y1 - pasekNarzedzi.y0 > pasekNarzedzi.x1 - pasekNarzedzi.x0;
  // Przy poziomym pasku okno jest za wąskie, żeby pisać obok listy, więc wolne miejsce zaczyna się pod nią.
  const gora = Math.max(POD_NAGLOWKIEM, okno.y0 + OD_BRZEGU, pionowyPasek ? 0 : listaOsob.y1 + POD_LISTA_OSOB);
  const nadPrzyblizaniem = karetka.x1 > przyblizanie.x0 - OD_PASKA;
  const dol = Math.min(
    okno.y1 - OD_BRZEGU,
    pionowyPasek ? Infinity : pasekNarzedzi.y0 - OD_PASKA,
    nadPrzyblizaniem ? przyblizanie.y0 - OD_PASKA : Infinity,
  );
  const dy = doZakresu(karetka.y0, karetka.y1, gora, dol);

  const przyLiscie = karetka.y0 - dy < listaOsob.y1 && karetka.y1 - dy > listaOsob.y0;
  const lewy = pionowyPasek ? pasekNarzedzi.x1 + OD_PASKA : okno.x0 + OD_BRZEGU;
  const prawy = pionowyPasek && przyLiscie ? listaOsob.x0 - OD_BRZEGU : okno.x1 - OD_BRZEGU;
  return { dx: doZakresu(karetka.x0, karetka.x1, lewy, prawy), dy };
}

/** O ile odcinek wystaje z zakresu. Gdy się nie mieści, liczy się jego koniec. */
function doZakresu(od: number, cel: number, najmniej: number, najwiecej: number): number {
  if (cel > najwiecej) return cel - najwiecej;
  return Math.min(0, od - najmniej);
}
