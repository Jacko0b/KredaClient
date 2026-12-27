/**
 * Moje zaznaczenie: identyfikatory elementów, ramka, którą je wybieram, i to, jak je właśnie przenoszę albo
 * zmieniam im rozmiar. Miejsca bierze zawsze z `Elementy`, więc ramka idzie za zmianami innych osób i za cofaniem.
 */
import { odNajnizszego, type Elementy, type Polozony } from "./elementy";
import {
  nachodza, otoczenie, powieksz, przesunObrys, suma, tenSamObrys, zawiera, type Obrys, type Odcinek, type Punkt,
} from "./geometria";
import { narysujObwodki, narysujRamke, narysujRamkeWybierania, narysujUchwyty, ZASIEG_RAMKI } from "./ramkaZaznaczenia";
import type { Czesci } from "./rodzaje/ksztalt";
import { czescSkalowana, przeskaluj, type ZmianaRozmiaru } from "./skalowanie";
import { liniaRamki, ODSTEP_RAMKI, trafiaWUchwyt, uchwytyRamki, type Uchwyt } from "./uchwyty";
import type { Uklad } from "./widok";

/** Zaznaczone elementy w trakcie przenoszenia albo zmiany rozmiaru, od najniższego. */
interface Ruszane {
  /** W stanie z chwili, gdy zacząłem. */
  zlapane: Polozony[];
  /** Do narysowania, przesunięte o `droga`: przy przenoszeniu te same co złapane, a przy zmianie rozmiaru już przeskalowane. */
  rysowane: Polozony[];
  droga: Odcinek;
  /** Uchwyt, którym zmieniam rozmiar. */
  uchwyt?: Uchwyt;
}

/**
 * `odswiez` rysuje od nowa podany obszar tablicy, a `dlugoscNaTablicy` zamienia piksele ekranu na długość na niej.
 * `poCzyZaznaczono` słyszy tylko o zmianie między „nic” a „coś”, a `poKsztaltach` o zmianie kolorów zaznaczonych kształtów.
 * Oba poznają wynik ramki wybierania dopiero po jej puszczeniu.
 */
export function utworzZaznaczenie(
  elementy: Elementy,
  odswiez: (obszar: Obrys) => void,
  dlugoscNaTablicy: (piksele: number) => number,
  poCzyZaznaczono: (czy: boolean) => void,
  poKsztaltach: (ksztalty: Czesci[]) => void,
) {
  let zaznaczone = new Set<string>();
  /** Ramka, którą właśnie ciągnę, i zaznaczenie sprzed niej. */
  let wybieranie: { ramka: Obrys; przedtem: Set<string> } | null = null;
  let ruszane: Ruszane | null = null;
  /** Obrysy zaznaczonych elementów tam, gdzie je teraz widać. */
  let obrysy: Obrys[] = [];
  /** Część wspólnego obrysu, którą zmieniają uchwyty. Null, gdy ich nie widać. */
  let skalowana: Obrys | null = null;
  /** Prostokąt wokół obrysów i ramki wybierania. */
  let zajete: Obrys | null = null;
  /** To, o czym ostatnio usłyszał `poCzyZaznaczono`. */
  let ogloszone = false;
  /** To, o czym ostatnio usłyszał `poKsztaltach`, w JSON. */
  let ogloszoneKsztalty = "[]";

  function polozone(): Polozony[] {
    return [...zaznaczone].flatMap((id) => elementy.znajdz(id) ?? []).sort(odNajnizszego);
  }

  function obecneObrysy(): Obrys[] {
    if (!ruszane) return polozone().map(({ obrys }) => obrys);
    const { rysowane, droga } = ruszane;
    return rysowane.map(({ obrys }) => przesunObrys(obrys, droga));
  }

  function widoczneUchwyty(): Uchwyt[] {
    if (ruszane?.uchwyt) return [ruszane.uchwyt];
    return skalowana ? uchwytyRamki(obrysy.reduce(suma), skalowana, dlugoscNaTablicy(1)) : [];
  }

  /** Do wywołania po każdej zmianie zaznaczenia, ramki wybierania lub tego, co ruszam. */
  function przerysuj() {
    const poprzednie = zajete;
    obrysy = obecneObrysy();
    skalowana = zaznaczone.size > 0 && !wybieranie && !ruszane ? czescSkalowana(polozone()) : null;
    zajete = wspolny(wybieranie ? [...obrysy, wybieranie.ramka] : obrysy);
    for (const miejsce of [poprzednie, zajete]) {
      if (miejsce) odswiez(powieksz(miejsce, dlugoscNaTablicy(ZASIEG_RAMKI)));
    }
    oglos();
  }

  function oglos() {
    if (wybieranie) return;
    const czyZaznaczono = zaznaczone.size > 0;
    if (czyZaznaczono !== ogloszone) {
      ogloszone = czyZaznaczono;
      poCzyZaznaczono(czyZaznaczono);
    }
    // Ruch nie zmienia kolorów, a zbieranie ich w każdej klatce kosztuje. Zmianę innej osoby ogłasza koniec ruchu.
    if (ruszane) return;
    const ksztalty = rozneCzesci(polozone());
    const zapis = JSON.stringify(ksztalty);
    if (zapis !== ogloszoneKsztalty) {
      ogloszoneKsztalty = zapis;
      poKsztaltach(ksztalty);
    }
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
    /** Pokazuje zaznaczone elementy przesunięte o tyle od miejsc z chwili, gdy zacząłem. */
    przenies(droga: Odcinek) {
      const zlapane = ruszane?.zlapane ?? polozone();
      ruszane = { zlapane, rysowane: zlapane, droga };
      przerysuj();
    },
    /** Pokazuje zaznaczone elementy w nowym rozmiarze, zawsze liczonym od tego z chwili, gdy zacząłem. */
    zmienRozmiar(zmiana: ZmianaRozmiaru) {
      const zlapane = ruszane?.zlapane ?? polozone();
      ruszane = { zlapane, rysowane: przeskaluj(zlapane, zmiana), droga: { dx: 0, dy: 0 }, uchwyt: zmiana.uchwyt };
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
      if (!teSameObrysy(obrysy, obecneObrysy())) przerysuj();
      else oglos(); // kolor zmienia się bez zmiany obrysu
      return zniknely.map(({ obrys }) => obrys);
    },
    /** Czy punkt leży w ramce zaznaczenia. */
    obejmuje(punkt: Punkt): boolean {
      const wspolnyObrys = wspolny(obrysy);
      return wspolnyObrys !== null && nachodza(wspolnyObrys, otoczenie(punkt, dlugoscNaTablicy(ODSTEP_RAMKI)));
    },
    /** Uchwyt, w którego pole o tym promieniu na tablicy trafia punkt. */
    uchwytPod(punkt: Punkt, promien: number): Uchwyt | undefined {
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
      else if (wspolnyObrys) {
        narysujRamke(ctx, wspolnyObrys, obszar, uklad, devicePixelRatio);
        narysujUchwyty(ctx, widoczneUchwyty(), ruszane !== null, wspolnyObrys, obszar, uklad, devicePixelRatio);
      }
    },
  };
}

/** Każde połączenie kolorów raz, od najniższego kształtu, który je ma. */
function rozneCzesci(polozone: Polozony[]): Czesci[] {
  const rozne = new Map<string, Czesci>();
  for (const { element } of polozone) {
    if (element.rodzaj !== "ksztalt") continue;
    const czesci = { kolor: element.kolor, wypelnienie: element.wypelnienie };
    rozne.set(JSON.stringify(czesci), czesci);
  }
  return [...rozne.values()];
}

function wspolny(obrysy: Obrys[]): Obrys | null {
  return obrysy.length > 0 ? obrysy.reduce(suma) : null;
}

function teSameObrysy(a: Obrys[], b: Obrys[]): boolean {
  return a.length === b.length && a.every((obrys, i) => tenSamObrys(obrys, b[i]));
}

/** Zbiór z dodanymi identyfikatorami, których w nim nie było, i bez tych, które były. */
function przelaczone(zbior: Set<string>, identyfikatory: string[]): Set<string> {
  const wynik = new Set(zbior);
  for (const id of identyfikatory) {
    if (!wynik.delete(id)) wynik.add(id);
  }
  return wynik;
}
