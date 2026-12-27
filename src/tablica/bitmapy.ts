/**
 * Pliki obrazów w pamięci przeglądarki. Pobiera plik dopiero, gdy ktoś chce narysować jego element, i trzyma go
 * zdekodowanego w wielkości dopasowanej do przybliżenia, bo dekodowanie w każdej klatce zatrzymałoby przesuwanie.
 * Zapomina obrazy, które odeszły dalej niż o rząd kawałków od ekranu.
 */
import type { Elementy } from "./elementy";
import { nachodza, type Obrys } from "./geometria";
import { obszarZZapasem } from "./kawalki";
import { obraz, type Obraz } from "./rodzaje/obraz";

export type PobierzObraz = (skrot: string, sygnal: AbortSignal) => Promise<Blob>;

interface OtoczenieBitmap {
  elementy: Elementy;
  pobierz: PobierzObraz;
  widocznyObszar(): Obrys;
  /** Ile pikseli płótna ma teraz jednostka współrzędnych tablicy. */
  skala(): number;
  /** Rysuje od nowa obszar tablicy. */
  odswiez(obszar: Obrys): void;
}

interface Wymiary {
  width: number;
  height: number;
}

interface Gotowa {
  bitmapa: ImageBitmap;
  /** Wymiary samego pliku. */
  wymiary: Wymiary;
  /** Ile razy bitmapa została zmniejszona o połowę. */
  polowienia: number;
}

interface Wpis {
  /** Elementy z tym plikiem, które leżą w pobliżu ekranu, w ostatnim znanym miejscu. */
  elementy: Map<string, Obraz>;
  przerwanie: AbortController;
  plik?: Blob;
  gotowa?: Gotowa;
  dekoduje: boolean;
  /** Pliku nie udało się pobrać albo zdekodować. */
  nieudany: boolean;
}

export function utworzBitmapy({ elementy, pobierz, widocznyObszar, skala, odswiez }: OtoczenieBitmap) {
  const wpisy = new Map<string, Wpis>();
  /** Obrazy dekodują się po jednym, bo duże zdjęcie zajmuje przy tym nawet 200 MB. */
  let dekodowanie = Promise.resolve();

  function zacznij(skrot: string, zrodlo: PobierzObraz): Wpis {
    const wpis: Wpis = { elementy: new Map(), przerwanie: new AbortController(), dekoduje: false, nieudany: false };
    wpisy.set(skrot, wpis);
    zrodlo(skrot, wpis.przerwanie.signal).then(
      (plik) => {
        wpis.plik = plik;
        dopasuj(wpis);
      },
      () => (wpis.nieudany = true),
    );
    return wpis;
  }

  function zapomnij(skrot: string, { przerwanie, gotowa }: Wpis) {
    przerwanie.abort();
    gotowa?.bitmapa.close();
    wpisy.delete(skrot);
  }

  /** Bitmapa ma co najmniej tyle pikseli, ile zajmuje na ekranie, ale mniej niż dwa razy tyle na każdym boku. */
  function potrzebnePolowienia({ width, height }: Wymiary, wpis: Wpis): number {
    const zapasy = [...wpis.elementy.values()].map(({ szerokosc, wysokosc }) =>
      Math.min(width / (szerokosc * skala()), height / (wysokosc * skala())),
    );
    return Math.max(0, Math.floor(Math.log2(Math.min(...zapasy))));
  }

  /** Dekoduje plik, jeśli bitmapy nie ma albo ma złą wielkość. Do tego czasu widać poprzednią. */
  function dopasuj(wpis: Wpis) {
    const { plik, gotowa, dekoduje, nieudany, przerwanie } = wpis;
    if (!plik || dekoduje || nieudany || przerwanie.signal.aborted) return;
    if (gotowa && gotowa.polowienia === potrzebnePolowienia(gotowa.wymiary, wpis)) return;
    wpis.dekoduje = true;
    dekodowanie = dekodowanie.then(async () => {
      await zdekoduj(wpis, plik);
      wpis.dekoduje = false;
      dopasuj(wpis); // przybliżenie mogło się w tym czasie zmienić
    });
  }

  async function zdekoduj(wpis: Wpis, plik: Blob) {
    const { signal } = wpis.przerwanie;
    if (signal.aborted) return;
    try {
      const gotowa = await zmniejszona(plik, (wymiary) => potrzebnePolowienia(wymiary, wpis));
      if (signal.aborted) {
        gotowa.bitmapa.close();
        return;
      }
      wpis.gotowa?.bitmapa.close();
      wpis.gotowa = gotowa;
      odswiezElementy(wpis);
    } catch {
      wpis.nieudany = true;
    }
  }

  function odswiezElementy(wpis: Wpis) {
    wpis.elementy.forEach((element) => odswiez(obraz.obrys(element)));
  }

  /** Zostawia przy pliku tylko elementy z obszaru. Usunięte liczą się tam, gdzie były, więc cofnięcie widać od razu. */
  function zostawWObszarze({ elementy: jego }: Wpis, obszar: Obrys) {
    for (const [id, ostatni] of jego) {
      const obecny = elementy.znajdz(id)?.element;
      const element = obecny?.rodzaj === "obraz" ? obecny : ostatni;
      if (nachodza(obraz.obrys(element), obszar)) jego.set(id, element);
      else jego.delete(id);
    }
  }

  /** Zaczyna od nowa pobieranie tego, czego się nie udało pobrać. */
  function ponow() {
    for (const [skrot, wpis] of wpisy) {
      if (!wpis.nieudany) continue;
      zapomnij(skrot, wpis);
      odswiezElementy(wpis); // rysowanie poprosi o plik jeszcze raz
    }
  }

  return {
    /** Dla elementu, który właśnie się rysuje. Gdy pliku jeszcze nie ma, zaczyna go pobierać, a potem odświeża element. */
    znajdz(element: Obraz): ImageBitmap | undefined {
      const wpis = wpisy.get(element.skrot) ?? zacznij(element.skrot, pobierz);
      wpis.elementy.set(element.id, element);
      return wpis.gotowa?.bitmapa;
    },
    /** Podaje plik elementu, który zaraz trafi na tablicę, żeby nie pobierać go z powrotem z serwera. */
    podaj(element: Obraz, plik: Blob) {
      ponow(); // serwer właśnie przyjął plik, więc znów odpowiada
      const wpis = wpisy.get(element.skrot) ?? zacznij(element.skrot, () => Promise.resolve(plik));
      wpis.elementy.set(element.id, element);
    },
    /** Do wywołania po każdej zmianie widoku lub elementów. */
    nadaz() {
      const ekran = widocznyObszar();
      const wPoblizu = obszarZZapasem(ekran);
      for (const [skrot, wpis] of wpisy) {
        // Nieudany znika już za brzegiem ekranu, więc po powrocie pobiera się od nowa.
        zostawWObszarze(wpis, wpis.nieudany ? ekran : wPoblizu);
        if (wpis.elementy.size === 0) zapomnij(skrot, wpis);
        else dopasuj(wpis);
      }
    },
    ponow,
    usun() {
      wpisy.forEach((wpis, skrot) => zapomnij(skrot, wpis));
    },
  };
}

async function zmniejszona(plik: Blob, ilePolowien: (wymiary: Wymiary) => number): Promise<Gotowa> {
  const cala = await createImageBitmap(plik);
  const wymiary = { width: cala.width, height: cala.height };
  const polowienia = ilePolowien(wymiary);
  if (polowienia === 0) return { bitmapa: cala, wymiary, polowienia };
  const bitmapa = await createImageBitmap(cala, {
    resizeWidth: Math.max(1, Math.round(wymiary.width / 2 ** polowienia)),
    resizeHeight: Math.max(1, Math.round(wymiary.height / 2 ** polowienia)),
    resizeQuality: "medium",
  });
  cala.close();
  return { bitmapa, wymiary, polowienia };
}
