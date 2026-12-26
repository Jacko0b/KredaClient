/**
 * Cudze kursory: elementy DOM nad warstwami płótna. Każdy ma układ współrzędnych tablicy liczony od miejsca, w którym się
 * pojawił, więc za widokiem idzie razem z rysunkiem, a strzałka i nick mają stały rozmiar na ekranie.
 */
import type { Punkt } from "./geometria";
import { kolorOsoby } from "./koloryOsob";
import { ukladOdMiejsca, type Widok } from "./widok";

export interface CudzyKursor extends Punkt {
  /** Numer karty przeglądarki. Każda ma swój kursor. */
  karta: number;
  nick: string;
  /** Numer koloru osoby. */
  kolor: number;
}

/** Pokazany kursor: `uklad` nadąża za widokiem, a `znak` w nim sunie za ruchem osoby. */
interface Pokazany {
  start: Punkt;
  uklad: HTMLElement;
  znak: HTMLElement;
}

/**
 * Najdalej tyle od swojego startu odchodzi kursor. Przeglądarka przycina długości w CSS do około 33 mln pikseli, a tablica
 * jest dużo większa, więc dalej kursor pojawia się od nowa.
 */
const NAJDALEJ_OD_STARTU = 1_000_000;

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
  kontener.append(warstwa);
  const kursory = new Map<number, Pokazany>();

  function ustawUklad({ start, uklad }: Pokazany) {
    const { a, e, f } = ukladOdMiejsca(widok, 1, start); // w pikselach CSS, więc bez gęstości ekranu
    uklad.style.transform = `matrix(${a}, 0, 0, ${a}, ${e}, ${f})`;
    uklad.style.setProperty("--odskala", String(1 / a));
  }

  function utworz({ karta, x, y, nick, kolor }: CudzyKursor) {
    const uklad = document.createElement("div");
    const znak = document.createElement("div");
    znak.innerHTML = WYGLAD;
    znak.querySelector("span")!.textContent = nick;
    znak.style.setProperty("--kolor", kolorOsoby(kolor));
    uklad.append(znak);
    const kursor = { start: { x, y }, uklad, znak };
    ustawUklad(kursor);
    warstwa.append(uklad);
    kursory.set(karta, kursor);
  }

  function schowaj(karta: number) {
    kursory.get(karta)?.uklad.remove();
    kursory.delete(karta);
  }

  return {
    /** Do wywołania po każdej zmianie widoku. */
    nadaz: () => kursory.forEach(ustawUklad),
    pokaz(cudzy: CudzyKursor) {
      const obecny = kursory.get(cudzy.karta);
      if (!obecny || daleko(obecny.start, cudzy)) {
        schowaj(cudzy.karta);
        utworz(cudzy);
        return;
      }
      const { start, znak } = obecny;
      znak.style.translate = `${cudzy.x - start.x}px ${cudzy.y - start.y}px`;
    },
    schowaj,
    usun: () => warstwa.remove(),
  };
}

function daleko(start: Punkt, { x, y }: Punkt): boolean {
  return Math.max(Math.abs(x - start.x), Math.abs(y - start.y)) > NAJDALEJ_OD_STARTU;
}
