/**
 * Moje zaznaczenie: identyfikatory elementów, ramka, którą je wybieram, i droga, o którą je właśnie przenoszę. Miejsca
 * bierze zawsze z `Elementy`, więc ramka idzie za zmianami innych osób i za cofaniem.
 */
import { odNajnizszego, type Elementy, type Polozony } from "./elementy";
import {
  nachodza, otoczenie, powieksz, przesunObrys, suma, tenSamObrys, zawiera, type Obrys, type Odcinek, type Punkt,
} from "./geometria";
import { narysujObwodki, narysujRamke, narysujRamkeWybierania, ODSTEP_RAMKI, ZASIEG_RAMKI } from "./ramkaZaznaczenia";
import type { Uklad } from "./widok";

/**
 * `odswiez` rysuje od nowa podany obszar tablicy, a `dlugoscNaTablicy` zamienia piksele ekranu na długość na niej.
 * `poCzyZaznaczono` słyszy tylko o zmianie między „nic” a „coś”, a wynik ramki wybierania dopiero po jej puszczeniu.
 */
export function utworzZaznaczenie(
  elementy: Elementy,
  odswiez: (obszar: Obrys) => void,
  dlugoscNaTablicy: (piksele: number) => number,
  poCzyZaznaczono: (czy: boolean) => void,
) {
  let zaznaczone = new Set<string>();
  /** Ramka, którą właśnie ciągnę, i zaznaczenie sprzed niej. */
  let wybieranie: { ramka: Obrys; przedtem: Set<string> } | null = null;
  /** Elementy w miejscach z chwili, gdy zacząłem je przenosić, od najniższego, i ich droga od tego czasu. */
  let przenoszenie: { zlapane: Polozony[]; droga: Odcinek } | null = null;
  /** Obrysy zaznaczonych elementów tam, gdzie je teraz widać. */
  let obrysy: Obrys[] = [];
  /** Prostokąt wokół obrysów i ramki wybierania. */
  let zajete: Obrys | null = null;
  /** To, o czym ostatnio usłyszał `poCzyZaznaczono`. */
  let ogloszone = false;

  function polozone(): Polozony[] {
    return [...zaznaczone].flatMap((id) => elementy.znajdz(id) ?? []).sort(odNajnizszego);
  }

  function obecneObrysy(): Obrys[] {
    if (!przenoszenie) return polozone().map(({ obrys }) => obrys);
    const { zlapane, droga } = przenoszenie;
    return zlapane.map(({ obrys }) => przesunObrys(obrys, droga));
  }

  /** Do wywołania po każdej zmianie zaznaczenia, ramki wybierania lub tego, co przenoszę. */
  function przerysuj() {
    const poprzednie = zajete;
    obrysy = obecneObrysy();
    zajete = wspolny(wybieranie ? [...obrysy, wybieranie.ramka] : obrysy);
    for (const miejsce of [poprzednie, zajete]) {
      if (miejsce) odswiez(powieksz(miejsce, dlugoscNaTablicy(ZASIEG_RAMKI)));
    }
    const czyZaznaczono = zaznaczone.size > 0;
    if (wybieranie || czyZaznaczono === ogloszone) return;
    ogloszone = czyZaznaczono;
    poCzyZaznaczono(czyZaznaczono);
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
    przenosi: () => przenoszenie !== null,
    /** Przenoszone elementy w miejscach sprzed przenoszenia, od najniższego. */
    przenoszone: () => przenoszenie?.zlapane ?? [],
    /** Pokazuje zaznaczone elementy przesunięte o tyle od miejsc z pierwszego wywołania. Null oddaje im prawdziwe miejsca. */
    przenies(droga: Odcinek | null) {
      przenoszenie = droga && { zlapane: przenoszenie?.zlapane ?? polozone(), droga };
      przerysuj();
    },
    /**
     * Do wywołania po każdej zmianie `Elementy`. Usunięte elementy przestają być zaznaczone. Zwraca miejsca sprzed
     * przenoszenia tych, które były przenoszone.
     */
    nadaz(): Obrys[] {
      const usuniete = new Set([...zaznaczone].filter((id) => !elementy.znajdz(id)));
      usuniete.forEach((id) => zaznaczone.delete(id));
      const zniknely = przenoszenie?.zlapane.filter(({ element }) => usuniete.has(element.id)) ?? [];
      if (przenoszenie) {
        przenoszenie.zlapane = przenoszenie.zlapane.filter(({ element }) => !usuniete.has(element.id));
      }
      // Większość zmian dotyczy innych elementów, a odświeżanie dużej ramki kosztuje.
      if (!teSameObrysy(obrysy, obecneObrysy())) przerysuj();
      return zniknely.map(({ obrys }) => obrys);
    },
    /** Czy punkt leży w ramce zaznaczenia. */
    obejmuje(punkt: Punkt): boolean {
      const wspolnyObrys = wspolny(obrysy);
      return wspolnyObrys !== null && nachodza(wspolnyObrys, otoczenie(punkt, dlugoscNaTablicy(ODSTEP_RAMKI)));
    },
    narysuj(ctx: CanvasRenderingContext2D, obszar: Obrys, uklad: Uklad) {
      // Bez obwódek nie widać, że element wewnątrz wspólnej ramki nie jest zaznaczony.
      if (wybieranie || (obrysy.length > 1 && !przenoszenie)) {
        narysujObwodki(ctx, obrysy, obszar, uklad, devicePixelRatio);
      }
      const wspolnyObrys = wspolny(obrysy);
      if (wybieranie) narysujRamkeWybierania(ctx, wybieranie.ramka, uklad, devicePixelRatio);
      else if (wspolnyObrys) narysujRamke(ctx, wspolnyObrys, obszar, uklad, devicePixelRatio);
    },
  };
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
