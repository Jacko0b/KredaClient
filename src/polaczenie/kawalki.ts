/**
 * Które kawałki tablicy ma ta karta i w jakiej wersji. Po powrocie prosi dzięki temu tylko o różnice. Zasady wersji opisuje
 * PROTOKOL.md serwera w „Kolejności przy wejściu”.
 */
import type { Elementy, Polozony } from "../tablica/elementy";
import { nachodza, type Obrys } from "../tablica/geometria";
import { obrysKawalka, type KawalekWidoku, type NumerKawalka } from "../tablica/kawalki";
import type { DoSerwera, PorcjaKawalka } from "./protokol";

/** Tyle kawałków trzyma najwyżej przeglądarka i tyle mieści się w jednej prośbie. */
const NAJWIECEJ = 200;

interface Kawalek extends NumerKawalka {
  obrys: Obrys;
  /** Ostatnia wersja, którą znamy w całości. 0 znaczy, że żadnej. */
  wersja: number;
  /** Jest w ostatniej prośbie, więc serwer mówi nam o jego zmianach. */
  ogladany: boolean;
  /** Treść przyszła w całości choć raz. Sama wersja tego nie mówi, bo nietknięta tablica ma wersję 0. */
  wczytany: boolean;
  /** Ostatnia porcja jeszcze nie przyszła. */
  wczytuje: boolean;
  /** Prosiliśmy o całość, więc porcje sprzed tej z `odNowa` są spóźnioną odpowiedzią na poprzednią prośbę. */
  czekaNaCalosc: boolean;
  /** Co było w kawałku, gdy zaczął przychodzić od nowa. Po ostatniej porcji zapomina to, o czym serwer nic już nie powiedział. */
  sprzedCalosci: Set<Polozony>;
}

const klucz = ({ x, y }: NumerKawalka) => `${x},${y}`;

export class Kawalki {
  private readonly elementy: Elementy;
  /** Od najdawniej oglądanego. */
  private znane = new Map<string, Kawalek>();
  private prosba: KawalekWidoku[] = [];

  constructor(elementy: Elementy) {
    this.elementy = elementy;
  }

  /** Zapamiętuje, na co karta teraz patrzy, od najważniejszych. Zwraca false, gdy to te same kawałki co poprzednio. */
  ogladaj(numery: KawalekWidoku[]): boolean {
    const nowa = numery.slice(0, NAJWIECEJ);
    const poprzednie = new Set(this.prosba.map(klucz));
    if (nowa.length === poprzednie.size && nowa.every((numer) => poprzednie.has(klucz(numer)))) return false;
    this.prosba = nowa;
    return true;
  }

  /** Wiadomość z prośbą o oglądane kawałki. Od tej chwili każdy z nich czeka na odpowiedź. */
  popros(): DoSerwera {
    for (const kawalek of this.znane.values()) kawalek.ogladany = false;
    const kawalki = this.prosba.map((numer) => {
      const { x, y } = numer;
      const poprzedni = this.znane.get(klucz(numer));
      const wersja = poprzedni?.wersja ?? 0;
      this.znane.delete(klucz(numer)); // wstawiony od nowa trafia na koniec, czyli do ostatnio oglądanych
      this.znane.set(klucz(numer), {
        x, y, wersja, obrys: obrysKawalka(numer), ogladany: true, wczytuje: true, czekaNaCalosc: wersja === 0,
        wczytany: poprzedni?.wczytany ?? false,
        sprzedCalosci: new Set(),
      });
      return { x, y, wersja };
    });
    this.usunNadmiar();
    return { typ: "kawalki", kawalki };
  }

  przyjmij(porcja: PorcjaKawalka) {
    const kawalek = this.znane.get(klucz(porcja));
    if (!kawalek?.ogladany || (kawalek.czekaNaCalosc && !porcja.odNowa)) return;
    if (porcja.odNowa) {
      kawalek.czekaNaCalosc = false;
      kawalek.wersja = 0;
      kawalek.wczytuje = true; // mogła już przyjść w całości spóźniona odpowiedź na poprzednią prośbę
      // Nie zapominamy od razu: gdy wczytywanie się urwie, elementów wspólnych z sąsiednim kawałkiem nikt by już nie przysłał.
      kawalek.sprzedCalosci = this.elementy.zSerwera(kawalek.obrys);
    }
    if (porcja.usuniete.length > 0) {
      const usuniete = new Set(porcja.usuniete);
      // Element, który przeszedł do innego kawałka i już tam przyszedł, nie leży w tym, więc zostaje.
      this.elementy.zapomnij(({ element, obrys }) => usuniete.has(element.id) && nachodza(obrys, kawalek.obrys));
    }
    this.elementy.przyjmij(porcja.elementy.map((element) => ({ operacja: "dodaj", element })));
    if (!porcja.dalej) {
      this.elementy.zapomnij((stan) => kawalek.sprzedCalosci.has(stan));
      kawalek.sprzedCalosci.clear();
      kawalek.wersja = porcja.wersja;
      kawalek.wczytuje = false;
      kawalek.wczytany = true;
    }
  }

  /** Przyszła zapisana lista zmian. Kawałki, które są jeszcze w drodze, dowiedzą się o swojej wersji z ostatniej porcji. */
  podniesWersje(wersja: number) {
    for (const kawalek of this.znane.values()) {
      if (kawalek.ogladany && !kawalek.wczytuje) kawalek.wersja = Math.max(kawalek.wersja, wersja);
    }
  }

  /** Czy przyszło wszystko, o co prosiliśmy. */
  wczytane(): boolean {
    return ![...this.znane.values()].some(({ ogladany, wczytuje }) => ogladany && wczytuje);
  }

  /** Czy na ekranie jest miejsce, o którym jeszcze nie wiemy, co na nim leży. Rząd zapasu się nie liczy. */
  brakujeWidocznych(): boolean {
    return this.prosba.some((numer) => numer.widoczny && !this.znane.get(klucz(numer))?.wczytany);
  }

  /** Zapomina kawałki ponad limit, od najdawniej oglądanych, i te, których nie zdążyliśmy wczytać, a już ich nie widać. */
  private usunNadmiar() {
    const przed = this.znane.size;
    for (const [nazwa, { ogladany, wersja }] of this.znane) {
      if (!ogladany && (wersja === 0 || this.znane.size > NAJWIECEJ)) this.znane.delete(nazwa);
    }
    if (this.znane.size === przed) return;
    const zostaja = [...this.znane.values()];
    this.elementy.zapomnij(({ obrys }) => !zostaja.some((kawalek) => nachodza(obrys, kawalek.obrys)));
  }
}
