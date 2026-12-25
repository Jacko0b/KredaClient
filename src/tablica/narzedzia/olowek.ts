/** Ołówek: pokazuje kreskę w trakcie rysowania, a po puszczeniu dodaje ją do tablicy bez zbędnych punktów. */
import { odleglosc, punktPomiedzy } from "../geometria";
import { kreska, kreskaZPunktow, promienLinii, zmiennaKoncowka } from "../rodzaje/kreska";
import { usunZbednePunkty } from "../uproszczenie";
import type { Narzedzie, Otoczenie, PunktWskaznika } from "./narzedzie";

const TOLERANCJA = 0.2; // o tyle pikseli może przesunąć się linia lub zmienić jej promień po usunięciu punktów
const ODSTEP = 3; // w pikselach. Mysz podaje całe piksele, więc gęstsze punkty przy wolnym ruchu układałyby się w schodki.

/**
 * Dłuższa kreska dzieli się na kilka. Protokół dopuszcza 5000 przesunięć, ale cała wiadomość ma najwyżej 64 KB,
 * a jedno przesunięcie z naciskiem zajmuje w niej do 21 bajtów.
 */
export const NAJWIECEJ_PUNKTOW = 3000;

export function olowek(otoczenie: Otoczenie): Narzedzie {
  let id = "";
  let punkty: PunktWskaznika[] = [];
  let pominiety: PunktWskaznika | undefined; // miejsce wskaźnika, gdy jest za blisko ostatniego punktu

  const promien = ({ nacisk }: PunktWskaznika) => promienLinii(otoczenie.styl.grubosc, nacisk);

  function dodaj(punkt: PunktWskaznika) {
    const ostatni = punkty[punkty.length - 1];
    const blisko = odleglosc(ostatni, punkt) < otoczenie.dlugoscNaTablicy(ODSTEP);
    const takSamoGruby = Math.abs(promien(ostatni) - promien(punkt)) <= otoczenie.dlugoscNaTablicy(TOLERANCJA);
    if (blisko && takSamoGruby) {
      pominiety = punkt;
    } else {
      punkty.push(punkt);
      pominiety = undefined;
    }
  }

  /** Od nowa rysuje się tylko dorysowana końcówka, więc długa kreska nie zwalnia. */
  function pokaz(koncowka: PunktWskaznika[]) {
    const zmieniony = kreska.obrys(kreskaZPunktow(id, otoczenie.styl, koncowka));
    otoczenie.pokazNaZywo([kreskaZPunktow(id, otoczenie.styl, punkty)], zmieniony);
  }

  return {
    nacisnieto(punkt) {
      id = crypto.randomUUID();
      punkty = [punkt];
      pominiety = undefined;
      pokaz(punkty);
    },
    przesunieto(nowe) {
      const przedtem = punkty.length;
      const koncowka = zmiennaKoncowka(punkty);
      nowe.forEach(dodaj);
      if (punkty.length > przedtem) pokaz([...koncowka, ...punkty.slice(przedtem)]);
    },
    puszczono() {
      if (pominiety) punkty.push(pominiety); // linia kończy się tam, gdzie puszczono wskaźnik
      const potrzebne = usunZbednePunkty(punkty, promien, otoczenie.dlugoscNaTablicy(TOLERANCJA));
      otoczenie.pokazNaZywo([]);
      const czesci = podziel(potrzebne).map((czesc, i) =>
        kreskaZPunktow(i === 0 ? id : crypto.randomUUID(), otoczenie.styl, czesc),
      );
      otoczenie.wykonaj(czesci.map((element) => [{ operacja: "dodaj", element }]));
    },
  };
}

/**
 * Części stykają się w środku odcinka, bo tam i tak stykają się dwa łuki krzywej. Dzięki temu styk nie ma przerwy ani
 * załamania.
 */
function podziel(punkty: PunktWskaznika[]): PunktWskaznika[][] {
  const czesci: PunktWskaznika[][] = [];
  let reszta = punkty;
  while (reszta.length > NAJWIECEJ_PUNKTOW) {
    const wlasne = reszta.slice(0, NAJWIECEJ_PUNKTOW - 1);
    const dalsze = reszta.slice(NAJWIECEJ_PUNKTOW - 1);
    const styk = srodekOdcinka(wlasne[wlasne.length - 1], dalsze[0]);
    czesci.push([...wlasne, styk]);
    reszta = [styk, ...dalsze];
  }
  return [...czesci, reszta];
}

/** Protokół przyjmuje tylko liczby całkowite. */
function srodekOdcinka(od: PunktWskaznika, cel: PunktWskaznika): PunktWskaznika {
  const { x, y } = punktPomiedzy(od, cel, 0.5);
  const srodek = { x: Math.round(x), y: Math.round(y) };
  if (od.nacisk === undefined || cel.nacisk === undefined) return srodek;
  return { ...srodek, nacisk: Math.round((od.nacisk + cel.nacisk) / 2) };
}
