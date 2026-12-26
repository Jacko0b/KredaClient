/**
 * Cudze kursory: elementy DOM nad warstwami płótna. Stoją we współrzędnych tablicy, więc za widokiem idą razem z rysunkiem,
 * a strzałka i nick mają stały rozmiar na ekranie.
 */
import type { Punkt } from "./geometria";
import { kolorOsoby } from "./koloryOsob";
import { ukladWidoku, type Widok } from "./widok";

export interface CudzyKursor extends Punkt {
  /** Numer karty przeglądarki. Każda ma swój kursor. */
  karta: number;
  nick: string;
  /** Numer koloru osoby. */
  kolor: number;
}

// Ostrze strzałki jest w punkcie (2, 2) obrazka.
const WYGLAD = `
  <svg data-testid="kursor" width="20" height="24" viewBox="0 0 20 24">
    <path d="M2 2 L2 18.5 L6.4 14.6 L9.4 21.2 L12.4 19.9 L9.5 13.4 L15.4 13.1 Z" />
  </svg>
  <span></span>`;

export function utworzKursory(kontener: HTMLElement, widok: Widok) {
  const warstwa = document.createElement("div");
  warstwa.className = "kursory";
  warstwa.ariaHidden = "true";
  /** Jego układ współrzędnych to tablica. */
  const tablica = document.createElement("div");
  warstwa.append(tablica);
  kontener.append(warstwa);
  const kursory = new Map<number, HTMLElement>();

  function nadaz() {
    const { a, e, f } = ukladWidoku(widok, 1); // w pikselach CSS, więc bez gęstości ekranu
    tablica.style.transform = `matrix(${a}, 0, 0, ${a}, ${e}, ${f})`;
    tablica.style.setProperty("--odskala", String(1 / a));
  }

  function utworz({ karta, nick, kolor }: CudzyKursor) {
    const kursor = document.createElement("div");
    kursor.innerHTML = WYGLAD;
    kursor.querySelector("span")!.textContent = nick;
    kursor.style.setProperty("--kolor", kolorOsoby(kolor));
    kursory.set(karta, kursor);
    return kursor;
  }

  nadaz();

  return {
    /** Do wywołania po każdej zmianie widoku. */
    nadaz,
    pokaz(cudzy: CudzyKursor) {
      const obecny = kursory.get(cudzy.karta);
      const kursor = obecny ?? utworz(cudzy);
      kursor.style.translate = `${cudzy.x}px ${cudzy.y}px`;
      // Nowy trafia na stronę już na swoim miejscu, więc nie sunie z rogu.
      if (!obecny) tablica.append(kursor);
    },
    schowaj(karta: number) {
      kursory.get(karta)?.remove();
      kursory.delete(karta);
    },
    usun: () => warstwa.remove(),
  };
}
