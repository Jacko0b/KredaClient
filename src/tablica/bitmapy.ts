/**
 * Pliki obrazów w pamięci przeglądarki. Pobiera plik dopiero, gdy ktoś chce narysować jego element, i trzyma go
 * zdekodowanego w wielkości dopasowanej do przybliżenia i wspólnego limitu, bo dekodowanie w każdej klatce zatrzymałoby
 * przesuwanie. Zapomina obrazy, które odeszły dalej niż o rząd kawałków od ekranu.
 */
import type { Elementy } from "./elementy";
import { nachodza, type Obrys } from "./geometria";
import { obszarZZapasem } from "./kawalki";
import { obraz, type Obraz } from "./rodzaje/obraz";
import { podzielLimit, poPolowieniach, type Wymiary, type Zapotrzebowanie } from "./wielkoscBitmap";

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

interface Gotowa {
  bitmapa: ImageBitmap;
  /** Ile razy bitmapa została zmniejszona o połowę. */
  polowienia: number;
}

interface Wpis {
  /** Elementy z tym plikiem, które leżą w pobliżu ekranu, w ostatnim znanym miejscu. */
  elementy: Map<string, Obraz>;
  przerwanie: AbortController;
  plik?: Blob;
  /** Wymiary samego pliku, znane po pierwszym dekodowaniu. */
  wymiary?: Wymiary;
  gotowa?: Gotowa;
  /** Pliku nie udało się pobrać albo zdekodować. */
  nieudany: boolean;
}

export function utworzBitmapy({ elementy, pobierz, widocznyObszar, skala, odswiez }: OtoczenieBitmap) {
  const wpisy = new Map<string, Wpis>();
  let trwaDopasowanie = false;

  function zacznij(skrot: string, zrodlo: PobierzObraz): Wpis {
    const wpis: Wpis = { elementy: new Map(), przerwanie: new AbortController(), nieudany: false };
    wpisy.set(skrot, wpis);
    zrodlo(skrot, wpis.przerwanie.signal).then(
      (plik) => {
        wpis.plik = plik;
        void dopasuj();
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

  /** Bitmapa ma mieć co najmniej tyle pikseli, ile zajmuje na ekranie, ale mniej niż dwa razy tyle na każdym boku. */
  function polowieniaDlaEkranu({ width, height }: Wymiary, wpis: Wpis): number {
    const zapasy = [...wpis.elementy.values()].map(({ szerokosc, wysokosc }) =>
      Math.min(width / (szerokosc * skala()), height / (wysokosc * skala())),
    );
    return Math.max(0, Math.floor(Math.log2(Math.min(...zapasy))));
  }

  /** Ile połowień ma mieć teraz każda bitmapa. Bez plików, których wymiarów jeszcze nie znamy. */
  function zaplanuj(): Map<Wpis, number> {
    const potrzebne = new Map<Wpis, Zapotrzebowanie>();
    for (const wpis of wpisy.values()) {
      const { wymiary, nieudany } = wpis;
      if (wymiary && !nieudany) potrzebne.set(wpis, { wymiary, polowienia: polowieniaDlaEkranu(wymiary, wpis) });
    }
    return podzielLimit(potrzebne);
  }

  /**
   * Doprowadza bitmapy do planu, a do tego czasu widać poprzednie. Po jednej, bo duże zdjęcie zajmuje przy dekodowaniu nawet
   * 200 MB. Plan liczy za każdym razem od nowa, bo widok i elementy mogły się w tym czasie zmienić.
   */
  async function dopasuj() {
    if (trwaDopasowanie) return;
    trwaDopasowanie = true;
    for (;;) {
      const plan = zaplanuj();
      const niezgodne = [...wpisy.values()].filter(
        (wpis) => wpis.plik && !wpis.nieudany && (!wpis.gotowa || wpis.gotowa.polowienia !== plan.get(wpis)),
      );
      const nastepny = niezgodne.find(({ gotowa }) => !gotowa) ?? niezgodne[0]; // najpierw szare pola
      if (!nastepny?.plik) break;
      if (zaDuza(nastepny, plan)) await zmniejszZaDuze(plan);
      else await zdekoduj(nastepny, nastepny.plik);
    }
    trwaDopasowanie = false;
  }

  function zaDuza(wpis: Wpis, plan: Map<Wpis, number>): boolean {
    return wpis.gotowa !== undefined && wpis.gotowa.polowienia < (plan.get(wpis) ?? 0);
  }

  async function zmniejszZaDuze(plan: Map<Wpis, number>) {
    for (const [wpis, polowienia] of plan) {
      const { gotowa, wymiary } = wpis;
      if (gotowa && wymiary && zaDuza(wpis, plan)) await podmien(wpis, gotowa.bitmapa, wymiary, polowienia);
    }
  }

  async function zdekoduj(wpis: Wpis, plik: Blob) {
    let cala: ImageBitmap;
    try {
      cala = await createImageBitmap(plik);
    } catch {
      odrzuc(wpis);
      return;
    }
    const wymiary = { width: cala.width, height: cala.height };
    wpis.wymiary = wymiary;
    const plan = zaplanuj();
    await zmniejszZaDuze(plan); // zanim dojdzie nowa, żeby razem nigdy nie przekroczyły limitu
    await podmien(wpis, cala, wymiary, plan.get(wpis) ?? 0);
    if (wpis.gotowa?.bitmapa !== cala) cala.close();
  }

  /** Zastępuje bitmapę wpisu obrazem ze źródła, zmniejszonym względem pliku tyle razy, ile podano. */
  async function podmien(wpis: Wpis, zrodlo: ImageBitmap, wymiary: Wymiary, polowienia: number) {
    try {
      const bitmapa = polowienia === 0 ? zrodlo : await zmniejszona(zrodlo, poPolowieniach(wymiary, polowienia));
      if (wpis.przerwanie.signal.aborted) {
        bitmapa.close();
        return;
      }
      wpis.gotowa?.bitmapa.close();
      wpis.gotowa = { bitmapa, polowienia };
      odswiezElementy(wpis);
    } catch {
      odrzuc(wpis);
    }
  }

  /** Zostawia szare pole. */
  function odrzuc(wpis: Wpis) {
    wpis.nieudany = true;
    wpis.gotowa?.bitmapa.close();
    wpis.gotowa = undefined;
    odswiezElementy(wpis);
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
      }
      void dopasuj();
    },
    ponow,
    usun() {
      wpisy.forEach((wpis, skrot) => zapomnij(skrot, wpis));
    },
  };
}

function zmniejszona(zrodlo: ImageBitmap, { width, height }: Wymiary): Promise<ImageBitmap> {
  return createImageBitmap(zrodlo, { resizeWidth: width, resizeHeight: height, resizeQuality: "medium" });
}
