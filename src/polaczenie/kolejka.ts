/** Moje listy zmian, które czekają na potwierdzenie z serwera. Po powrocie połączenia idą od nowa, w tej samej kolejności. */
import type { Lista } from "../tablica/elementy";
import { najwyzejCo } from "./odstep";
import { MAKS_ROZMIAR, type DoSerwera } from "./protokol";

// Osoba może wysłać 100 wiadomości na sekundę. Listy zajmują połowę, a reszta zostaje na ruch na żywo i prośby o kawałki.
const ODSTEP = 20;

export interface Wysylka {
  jestPolaczenie(): boolean;
  wyslij(tekst: string): void;
  /** Lista nie mieści się w jednej wiadomości, więc serwer nigdy jej nie przyjmie. Trzeba ją zdjąć z kolejki. */
  zaDuza(lista: Lista): void;
}

export class Kolejka {
  private listy: Lista[] = [];
  /** Ile list od początku wysłało już obecne połączenie. */
  private wyslane = 0;
  private readonly wysylka: Wysylka;
  private readonly wyslijNastepna = najwyzejCo(ODSTEP, () => this.wyslijJedna());

  constructor(wysylka: Wysylka) {
    this.wysylka = wysylka;
  }

  dodaj(lista: Lista) {
    this.listy.push(lista);
    if (naTekst(lista).length > MAKS_ROZMIAR) this.wysylka.zaDuza(lista); // także bez połączenia, żeby nikt na nią nie czekał
    else this.wyslijNastepna();
  }

  /** Nowe połączenie: nie wiadomo, co z poprzedniego dotarło, więc wszystko idzie jeszcze raz. */
  wyslijOdNowa() {
    this.wyslane = 0;
    this.wyslijNastepna();
  }

  /** Serwer odpowiedział na listę, więc już na nic nie czeka. Zwraca ją, jeśli była w kolejce. */
  zdejmij(id: string): Lista | undefined {
    const numer = this.listy.findIndex((lista) => lista.id === id);
    if (numer === -1) return undefined;
    if (numer < this.wyslane) this.wyslane--;
    return this.listy.splice(numer, 1)[0];
  }

  pusta(): boolean {
    return this.listy.length === 0;
  }

  private wyslijJedna() {
    if (this.wyslane === this.listy.length || !this.wysylka.jestPolaczenie()) return;
    this.wysylka.wyslij(naTekst(this.listy[this.wyslane++]));
    this.wyslijNastepna();
  }
}

/** Same znaki ASCII, więc długość to liczba bajtów. */
function naTekst(lista: Lista): string {
  const wiadomosc: DoSerwera = { typ: "zmiana", ...lista };
  return JSON.stringify(wiadomosc);
}
