/** Podział tablicy na kawałki, czyli kwadraty 1024×1024 jednostki. Taki sam podział ma serwer. */
import { suma, type Obrys } from "./geometria";

const BOK = 10240; // w dziesiątych częściach jednostki

export interface NumerKawalka {
  x: number;
  y: number;
}

export interface KawalekWidoku extends NumerKawalka {
  /** False w rzędzie zapasu. */
  widoczny: boolean;
}

export function kluczKawalka({ x, y }: NumerKawalka): string {
  return `${x},${y}`;
}

/** Numery skrajnych kawałków, przez które przechodzi obszar. */
export function zakresKawalkow({ x0, y0, x1, y1 }: Obrys): Obrys {
  return { x0: Math.floor(x0 / BOK), y0: Math.floor(y0 / BOK), x1: Math.floor(x1 / BOK), y1: Math.floor(y1 / BOK) };
}

export function obrysKawalka({ x, y }: NumerKawalka): Obrys {
  return { x0: x * BOK, y0: y * BOK, x1: (x + 1) * BOK - 1, y1: (y + 1) * BOK - 1 };
}

/** Widoczne w obszarze kawałki razem z jednym rzędem zapasu, jako jeden prostokąt. */
export function obszarZZapasem(obszar: Obrys): Obrys {
  const { x0, y0, x1, y1 } = zakresKawalkow(obszar);
  return suma(obrysKawalka({ x: x0 - 1, y: y0 - 1 }), obrysKawalka({ x: x1 + 1, y: y1 + 1 }));
}

/** Kawałki widoczne w obszarze i jeden rząd zapasu wokół nich. Najpierw widoczne, a w każdej grupie od środka obszaru. */
export function kawalkiZZapasem(obszar: Obrys): KawalekWidoku[] {
  const { x0, y0, x1, y1 } = zakresKawalkow(obszar);
  const srodekX = (obszar.x0 + obszar.x1) / 2 / BOK;
  const srodekY = (obszar.y0 + obszar.y1) / 2 / BOK;
  const kawalki: (KawalekWidoku & { odSrodka: number })[] = [];
  for (let x = x0 - 1; x <= x1 + 1; x++) {
    for (let y = y0 - 1; y <= y1 + 1; y++) {
      const widoczny = x >= x0 && x <= x1 && y >= y0 && y <= y1;
      kawalki.push({ x, y, widoczny, odSrodka: Math.hypot(x + 0.5 - srodekX, y + 0.5 - srodekY) });
    }
  }
  kawalki.sort((a, b) => Number(b.widoczny) - Number(a.widoczny) || a.odSrodka - b.odSrodka);
  return kawalki.map(({ x, y, widoczny }) => ({ x, y, widoczny }));
}
