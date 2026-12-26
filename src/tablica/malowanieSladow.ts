/** Wygląd śladów lasera: rdzeń w kolorze osoby, a w jego środku białe światło. */
import { luki, polowy, type Luk, type PunktLinii } from "./krzywa";

// Szerokości w pikselach ekranu, więc ślad jest tak samo gruby przy każdym przybliżeniu.
const RDZEN = 6;
const SWIATLO = 2;
/** Tak daleko od swoich punktów sięga ślad, w pikselach ekranu. */
export const ZASIEG_SLADU = RDZEN / 2;

/** Grubość linii zmienia się co tyle pikseli ekranu: skoku nie widać, a wiele łuków maluje się jednym `stroke()`. */
const KROK_SZEROKOSCI = 0.5;

/** Punkty mają promień linii o szerokości 1: pół, gdy świecą w pełni, i zero, gdy zgasły. */
export interface SwiecacaLinia {
  kolor: string;
  punkty: PunktLinii[];
}

/** `piksel` to długość piksela ekranu na tablicy. */
export function namalujSlady(ctx: CanvasRenderingContext2D, slady: SwiecacaLinia[], piksel: number) {
  for (const { kolor, punkty } of slady) {
    pociagnij(ctx, punkty, RDZEN, kolor, piksel);
    // Światło leży zawsze na rdzeniu, więc zamiast krycia 90% ma od razu barwę, która by z niego wyszła.
    pociagnij(ctx, punkty, SWIATLO, `color-mix(in srgb, #ffffff 90%, ${kolor})`, piksel);
  }
}

function pociagnij(ctx: CanvasRenderingContext2D, punkty: PunktLinii[], szerokosc: number, kolor: string, piksel: number) {
  const ostatni = punkty[punkty.length - 1];
  if (punkty.every(({ x, y }) => x === ostatni.x && y === ostatni.y)) {
    // Linii bez długości stroke() nie rysuje.
    ctx.beginPath();
    ctx.arc(ostatni.x, ostatni.y, ostatni.promien * szerokosc * piksel, 0, 2 * Math.PI);
    ctx.fillStyle = kolor;
    ctx.fill();
    return;
  }
  ctx.strokeStyle = kolor;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const { grubosc, czesci } of odcinkiRownejGrubosci(luki(punkty), szerokosc)) {
    ctx.beginPath();
    ctx.moveTo(czesci[0].od.x, czesci[0].od.y);
    for (const { sterujacy, cel } of czesci) ctx.quadraticCurveTo(sterujacy.x, sterujacy.y, cel.x, cel.y);
    ctx.lineWidth = grubosc * piksel;
    ctx.stroke();
  }
}

/** Dzieli linię na kolejne odcinki, z których każdy ma jedną grubość w pikselach ekranu. Pomija te, które już zgasły. */
export function odcinkiRownejGrubosci(luki: Luk[], szerokosc: number): { grubosc: number; czesci: Luk[] }[] {
  const grubosc = ({ promien }: PunktLinii) => 2 * promien * szerokosc;
  // Po postoju wskaźnika sąsiednie punkty mogą się bardzo różnić wiekiem, więc i grubością.
  const podziel = (luk: Luk): Luk[] =>
    Math.abs(grubosc(luk.od) - grubosc(luk.cel)) > KROK_SZEROKOSCI ? polowy(luk).flatMap(podziel) : [luk];

  const odcinki: { grubosc: number; czesci: Luk[] }[] = [];
  for (const luk of luki.flatMap(podziel)) {
    const zaokraglona = Math.round(grubosc(luk.sterujacy) / KROK_SZEROKOSCI) * KROK_SZEROKOSCI;
    const ostatni = odcinki.at(-1);
    if (ostatni?.grubosc === zaokraglona) ostatni.czesci.push(luk);
    else odcinki.push({ grubosc: zaokraglona, czesci: [luk] });
  }
  return odcinki.filter(({ grubosc }) => grubosc > 0); // zerowej szerokości płótno nie przyjmuje i zostaje przy poprzedniej
}
