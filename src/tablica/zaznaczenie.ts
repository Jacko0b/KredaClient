/**
 * Moje zaznaczenie: identyfikatory elementów, ramka, którą je wybieram, i to, jak je właśnie przenoszę albo
 * zmieniam im rozmiar, razem ze strzałkami, które idą za swoimi celami. Zaznaczona sama linia ma zamiast ramki uchwyty na
 * końcach. Miejsca bierze zawsze z `Elementy`, więc ramka idzie za zmianami innych osób i za cofaniem.
 */
import { rozneCzesci } from "./czesciKsztaltow";
import { odNajnizszego, type Elementy, type Polozony } from "./elementy";
import {
  nachodza, otoczenie, powieksz, przesunObrys, suma, zawiera, type Obrys, type Odcinek, type Punkt,
} from "./geometria";
import { wspolneGroty, type WspolneGroty } from "./groty";
import { konceJedynego, koniecPod, przesunKoniec } from "./konceLinii";
import { przypieciaElementu, zaCelami, zInnymiCelami } from "./przypiecia";
import {
  narysujObwodki, narysujRamke, narysujRamkeWybierania, narysujUchwyty, narysujUchwytyKoncow, ZASIEG_RAMKI,
} from "./ramkaZaznaczenia";
import { rodzajElementu } from "./rodzaje";
import type { Czesci } from "./rodzaje/ksztalt";
import type { Konce } from "./rodzaje/rodzaj";
import { czescSkalowana, przeskaluj, type ZmianaRozmiaru } from "./skalowanie";
import { liniaRamki, ODSTEP_RAMKI, trafiaWUchwyt, uchwytyRamki, type DowolnyUchwyt, type Uchwyt } from "./uchwyty";
import type { Uklad } from "./widok";

/** Zaznaczone elementy w trakcie przenoszenia albo zmiany rozmiaru, od najniższego. */
interface Ruszane {
  /** W stanie z chwili, gdy zacząłem. */
  zlapane: Polozony[];
  /** Do narysowania, przesunięte o `droga`: bez przypięć do niezaznaczonych elementów, a przy zmianie rozmiaru przeskalowane. */
  rysowane: Polozony[];
  droga: Odcinek;
  /** Uchwyt, którym zmieniam rozmiar. */
  uchwyt?: DowolnyUchwyt;
}

export interface SluchaczeZaznaczenia {
  /** Czy coś jest zaznaczone: tylko po zmianie. Na początku nie jest. */
  poCzyZaznaczono?(czy: boolean): void;
  /** Groty zaznaczonych linii i strzałek: tylko po zmianie. Na początku null. */
  poGrotach?(groty: WspolneGroty): void;
  /** Kolory zaznaczonych kształtów, każde połączenie raz, od najniższego: tylko po zmianie. Na początku pusta lista. */
  poKsztaltach?(ksztalty: Czesci[]): void;
}

/**
 * `odswiez` rysuje od nowa podany obszar tablicy, a `dlugoscNaTablicy` zamienia piksele ekranu na długość na niej.
 * Słuchacze nie wiedzą o każdym ruchu, a wynik ramki wybierania poznają dopiero po jej puszczeniu.
 */
export function utworzZaznaczenie(
  elementy: Elementy,
  odswiez: (obszar: Obrys) => void,
  dlugoscNaTablicy: (piksele: number) => number,
  sluchacze: SluchaczeZaznaczenia,
) {
  let zaznaczone = new Set<string>();
  /** Ramka, którą właśnie ciągnę, i zaznaczenie sprzed niej. */
  let wybieranie: { ramka: Obrys; przedtem: Set<string> } | null = null;
  let ruszane: Ruszane | null = null;
  /** Zaznaczone elementy w stanie, w którym je teraz widać, ale bez drogi przenoszenia. */
  let widziane: Polozony[] = [];
  /** Ich obrysy tam, gdzie je teraz widać. */
  let obrysy: Obrys[] = [];
  /** Niezaznaczone strzałki przypięte do ruszanych elementów, tam, gdzie są naprawdę. */
  let przypiete: Polozony[] = [];
  /** Te same strzałki tam, gdzie je teraz widać, czyli za ruszanymi elementami. */
  let idace: Polozony[] = [];
  /** Końce linii, która jest zaznaczona sama i ma uchwyty na nich zamiast ramki. */
  let konce: Konce | null = null;
  /** Część wspólnego obrysu, którą zmieniają uchwyty. Null, gdy ich nie widać. */
  let skalowana: Obrys | null = null;
  /** Prostokąt wokół obrysów, idących strzałek i ramki wybierania. */
  let zajete: Obrys | null = null;
  /** To, o czym ostatnio usłyszeli `poCzyZaznaczono` i `poGrotach`. */
  let ogloszone: { czy: boolean; groty: WspolneGroty } = { czy: false, groty: null };
  /** Kolory, o których ostatnio usłyszał `poKsztaltach`, w JSON. */
  let ogloszoneKsztalty = "[]";

  function polozone(): Polozony[] {
    return [...zaznaczone].flatMap((id) => elementy.znajdz(id) ?? []).sort(odNajnizszego);
  }

  function obecne(): Polozony[] {
    return ruszane?.rysowane ?? polozone();
  }

  /** Koniec przypięty do niezaznaczonego elementu się odpina, bo inaczej nie ruszyłby się razem ze strzałką. */
  function odpiete(zlapane: Polozony[]): Polozony[] {
    return zlapane.map((polozony) => ({
      ...polozony,
      element: zInnymiCelami(polozony.element, (cel) => (zaznaczone.has(cel) ? cel : undefined)),
    }));
  }

  function przypieteDoRuszanych(): Polozony[] {
    if (!ruszane) return [];
    return elementy
      .przypieteDo(ruszane.rysowane.map(({ element }) => element.id))
      .filter(({ element }) => !zaznaczone.has(element.id));
  }

  function zaRuszanymi(strzalki: Polozony[]): Polozony[] {
    if (!ruszane || strzalki.length === 0) return [];
    const { rysowane, droga } = ruszane;
    return zaCelami(strzalki, rysowane.map(({ element }) => rodzajElementu(element).przesun(element, droga.dx, droga.dy)));
  }

  /** Koniec linii, który właśnie ciągnę. */
  function trzymanyKoniec() {
    return typeof ruszane?.uchwyt === "string" ? ruszane.uchwyt : null;
  }

  /** Tylko uchwyty ramki. */
  function widoczneUchwyty(): Uchwyt[] {
    if (typeof ruszane?.uchwyt === "object") return [ruszane.uchwyt];
    return skalowana ? uchwytyRamki(obrysy.reduce(suma), skalowana, dlugoscNaTablicy(1)) : [];
  }

  /** Do wywołania po każdej zmianie zaznaczenia, ramki wybierania lub tego, co ruszam. */
  function przerysuj() {
    const poprzednie = zajete;
    const droga = ruszane?.droga ?? { dx: 0, dy: 0 };
    widziane = obecne();
    obrysy = widziane.map(({ obrys }) => przesunObrys(obrys, droga));
    konce = wybieranie ? null : konceJedynego(widziane, droga);
    skalowana = widziane.length > 0 && !konce && !wybieranie && !ruszane ? czescSkalowana(widziane) : null;
    przypiete = przypieteDoRuszanych();
    idace = zaRuszanymi(przypiete);
    zajete = wspolny([...obrysy, ...idace.map(({ obrys }) => obrys), ...(wybieranie ? [wybieranie.ramka] : [])]);
    for (const miejsce of [poprzednie, zajete]) {
      if (miejsce) odswiez(powieksz(miejsce, dlugoscNaTablicy(ZASIEG_RAMKI)));
    }
    if (!wybieranie) oglos();
  }

  function oglos() {
    const { czy, groty } = ogloszone;
    ogloszone = { czy: zaznaczone.size > 0, groty: wspolneGroty(widziane.map(({ element }) => element)) };
    if (ogloszone.czy !== czy) sluchacze.poCzyZaznaczono?.(ogloszone.czy);
    if (ogloszone.groty !== groty) sluchacze.poGrotach?.(ogloszone.groty);

    // Ruch nie zmienia kolorów, a zbieranie ich w każdej klatce kosztuje. Zmianę innej osoby ogłasza koniec ruchu.
    if (ruszane) return;
    const ksztalty = rozneCzesci(widziane.map(({ element }) => element));
    const zapis = JSON.stringify(ksztalty);
    if (zapis === ogloszoneKsztalty) return;
    ogloszoneKsztalty = zapis;
    sluchacze.poKsztaltach?.(ksztalty);
  }

  function zaznacz(identyfikatory: Iterable<string>) {
    zaznaczone = new Set([...identyfikatory].filter((id) => elementy.znajdz(id)));
    przerysuj();
  }

  return {
    /** Czy nic nie jest zaznaczone ani wybierane. */
    puste: () => zaznaczone.size === 0 && !wybieranie,
    zaznaczony: (id: string) => zaznaczone.has(id),
    /** Od najniższego do najwyższego. */
    zaznaczone: () => polozone().map(({ element }) => element),
    /** Zastępuje całe zaznaczenie. */
    zaznacz,
    /** Dodaje element do zaznaczenia, a zaznaczony odejmuje. */
    przelacz: (id: string) => zaznacz(przelaczone(zaznaczone, [id])),
    /** Null kończy wybieranie i zostawia jego wynik. */
    wybieraj(ramka: Obrys | null, przelacza = false) {
      if (!ramka) {
        wybieranie = null;
        przerysuj();
        return;
      }
      const przedtem = wybieranie?.przedtem ?? zaznaczone;
      wybieranie = { ramka, przedtem };
      const wRamce = elementy.polozoneW(ramka).filter(({ obrys }) => zawiera(ramka, obrys)).map(({ element }) => element.id);
      zaznacz(przelacza ? przelaczone(przedtem, wRamce) : wRamce);
    },
    /** Oddaje zaznaczenie sprzed ramki wybierania, jeśli właśnie ją ciągnę. */
    przerwijWybieranie() {
      if (!wybieranie) return;
      const { przedtem } = wybieranie;
      wybieranie = null;
      zaznacz(przedtem);
    },
    /** To, co przenoszę albo skaluję. Null, gdy nic. */
    ruszane: (): Readonly<Ruszane> | null => ruszane,
    /** Niezaznaczone strzałki, które idą za tym, co przenoszę albo skaluję. */
    idace: (): readonly Polozony[] => idace,
    /** Element, do którego przypnie się koniec linii, jeśli go teraz puszczę. */
    prowadzonyCel(): string | undefined {
      const koniec = trzymanyKoniec();
      const [linia] = widziane; // nie ma jej, gdy ktoś ją w tym czasie usunął
      return koniec && linia ? przypieciaElementu(linia.element)[koniec]?.element : undefined;
    },
    /** Pokazuje zaznaczone elementy przesunięte o tyle od miejsc z chwili, gdy zacząłem. */
    przenies(droga: Odcinek) {
      const zlapane = ruszane?.zlapane ?? polozone();
      ruszane = { zlapane, rysowane: ruszane?.rysowane ?? odpiete(zlapane), droga };
      przerysuj();
    },
    /** Pokazuje zaznaczone elementy w nowym rozmiarze, zawsze liczonym od tego z chwili, gdy zacząłem. */
    zmienRozmiar(zmiana: ZmianaRozmiaru<DowolnyUchwyt>) {
      const zlapane = ruszane?.zlapane ?? polozone();
      const { uchwyt } = zmiana;
      const rysowane = typeof uchwyt === "string"
        ? przesunKoniec(zlapane, { ...zmiana, uchwyt }, (punkt, promien) => elementy.trafione(punkt, promien))
        : przeskaluj(odpiete(zlapane), { ...zmiana, uchwyt });
      ruszane = { zlapane, rysowane, droga: { dx: 0, dy: 0 }, uchwyt };
      przerysuj();
    },
    /** Ruszane elementy znów widać tam, gdzie są naprawdę. */
    przestanRuszac() {
      ruszane = null;
      przerysuj();
    },
    /**
     * Do wywołania po każdej zmianie `Elementy`. Usunięte elementy przestają być zaznaczone. Zwraca miejsca
     * tych, które były ruszane, sprzed przesunięcia o `droga`.
     */
    nadaz(): Obrys[] {
      const usuniete = new Set([...zaznaczone].filter((id) => !elementy.znajdz(id)));
      usuniete.forEach((id) => zaznaczone.delete(id));
      const zniknely = ruszane?.rysowane.filter(({ element }) => usuniete.has(element.id)) ?? [];
      if (ruszane && zniknely.length > 0) {
        const zostaje = ({ element }: Polozony) => !usuniete.has(element.id);
        ruszane.zlapane = ruszane.zlapane.filter(zostaje);
        ruszane.rysowane = ruszane.rysowane.filter(zostaje);
      }
      // Większość zmian dotyczy innych elementów, a odświeżanie dużej ramki kosztuje.
      if (!teSameElementy(widziane, obecne()) || !teSameElementy(przypiete, przypieteDoRuszanych())) przerysuj();
      return zniknely.map(({ obrys }) => obrys);
    },
    /** Czy punkt leży w ramce zaznaczenia. Zaznaczona sama linia jej nie ma. */
    obejmuje(punkt: Punkt): boolean {
      if (konce) return false;
      const wspolnyObrys = wspolny(obrysy);
      return wspolnyObrys !== null && nachodza(wspolnyObrys, otoczenie(punkt, dlugoscNaTablicy(ODSTEP_RAMKI)));
    },
    /** Uchwyt, w którego pole o tym promieniu na tablicy trafia punkt. */
    uchwytPod(punkt: Punkt, promien: number): DowolnyUchwyt | undefined {
      if (konce) return koniecPod(punkt, konce, dlugoscNaTablicy(1), promien);
      const wspolnyObrys = wspolny(obrysy);
      if (!wspolnyObrys) return undefined;
      const linia = liniaRamki(wspolnyObrys, dlugoscNaTablicy(1));
      return widoczneUchwyty().find((uchwyt) => trafiaWUchwyt(punkt, uchwyt, linia, promien));
    },
    narysuj(ctx: CanvasRenderingContext2D, obszar: Obrys, uklad: Uklad) {
      // Bez obwódek nie widać, że element wewnątrz wspólnej ramki nie jest zaznaczony.
      if (wybieranie || (obrysy.length > 1 && !ruszane)) {
        narysujObwodki(ctx, obrysy, obszar, uklad, devicePixelRatio);
      }
      const wspolnyObrys = wspolny(obrysy);
      if (wybieranie) narysujRamkeWybierania(ctx, wybieranie.ramka, uklad, devicePixelRatio);
      else if (konce) {
        const przypiecia = przypieciaElementu(widziane[0].element);
        narysujUchwytyKoncow(ctx, konce, trzymanyKoniec(), przypiecia, uklad, devicePixelRatio);
      }
      else if (wspolnyObrys) {
        narysujRamke(ctx, wspolnyObrys, obszar, uklad, devicePixelRatio);
        narysujUchwyty(ctx, widoczneUchwyty(), ruszane !== null, wspolnyObrys, obszar, uklad, devicePixelRatio);
      }
    },
  };
}

function wspolny(obrysy: Obrys[]): Obrys | null {
  return obrysy.length > 0 ? obrysy.reduce(suma) : null;
}

/** Każda zmiana elementu to nowy obiekt, więc wystarczy porównać obiekty. */
function teSameElementy(a: Polozony[], b: Polozony[]): boolean {
  return a.length === b.length && a.every(({ element }, i) => element === b[i].element);
}

/** Zbiór z dodanymi identyfikatorami, których w nim nie było, i bez tych, które były. */
function przelaczone(zbior: Set<string>, identyfikatory: string[]): Set<string> {
  const wynik = new Set(zbior);
  for (const id of identyfikatory) {
    if (!wynik.delete(id)) wynik.add(id);
  }
  return wynik;
}
