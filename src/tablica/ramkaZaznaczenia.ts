/** Wygląd ramki wokół zaznaczenia. Wymiary są w pikselach ekranu, więc ramka jest taka sama przy każdym przybliżeniu. */
import { czescWspolna, powieksz, pusty, type Obrys } from "./geometria";
import { obszarWUkladzie, type Uklad } from "./widok";

/** Tyle pikseli od obrysu elementów leży zewnętrzny brzeg ramki. */
export const ODSTEP_RAMKI = 8;
const LINIA = 2;
const KOLOR = "#f76c00"; // $color-front
/** Po obu stronach linii, żeby było ją widać także na pomarańczowych i ciemnych kreskach. */
const BIEL = 1;
const ROGI = 4;
/** Tak daleko od obrysu elementów może sięgać to, co narysowano, razem z wygładzonym brzegiem. */
export const ZASIEG_RAMKI = ODSTEP_RAMKI + BIEL + 1;

/** `obszar` to część tablicy, którą widać po narysowaniu, a `gestosc` to piksele płótna na piksel ekranu. */
export function narysujRamke(ctx: CanvasRenderingContext2D, obrys: Obrys, obszar: Obrys, uklad: Uklad, gestosc: number) {
  const srodekLinii = powieksz(obszarWUkladzie(uklad, obrys), (ODSTEP_RAMKI - LINIA / 2) * gestosc);
  // Płótno gubi dokładność wielkich liczb, więc ramka kończy się tuż za tym, co widać, razem z rogami.
  const okolica = powieksz(obszarWUkladzie(uklad, obszar), 2 * ZASIEG_RAMKI * gestosc);
  const { x0, y0, x1, y1 } = czescWspolna(srodekLinii, okolica);
  if (pusty({ x0, y0, x1, y1 })) return;

  ctx.save();
  ctx.resetTransform(); // od razu w pikselach płótna, jak kropki tła
  ctx.beginPath();
  ctx.roundRect(x0, y0, x1 - x0, y1 - y0, ROGI * gestosc);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = (LINIA + 2 * BIEL) * gestosc;
  ctx.stroke();
  ctx.strokeStyle = KOLOR;
  ctx.lineWidth = LINIA * gestosc;
  ctx.stroke();
  ctx.restore();
}
