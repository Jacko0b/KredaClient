/**
 * Wspólne dla ołówka i zakreślacza: pokazuje kreskę w trakcie rysowania, a po puszczeniu dodaje ją do tablicy bez
 * zbędnych punktów.
 */
import { odleglosc } from "../geometria";
import { kreska, kreskaZPunktow, promienLinii, zmiennaKoncowka } from "../rodzaje/kreska";
import { usunZbednePunkty } from "../uproszczenie";
import type { Narzedzie, Otoczenie, PunktWskaznika } from "./narzedzie";

/** O tyle pikseli może przesunąć się linia lub zmienić jej promień po usunięciu punktów. */
export const TOLERANCJA = 0.2;
const ODSTEP = 3; // w pikselach. Mysz podaje całe piksele, więc gęstsze punkty przy wolnym ruchu układałyby się w schodki.

/**
 * Tyle punktów ma najwyżej jeden element. Protokół dopuszcza 5000 przesunięć, ale cała wiadomość ma najwyżej 64 KB,
 * a jedno przesunięcie z naciskiem zajmuje w niej do 21 bajtów.
 */
export const NAJWIECEJ_PUNKTOW = 3000;

/** Zwraca te z punktów, które wystarczą, żeby linia odeszła od pierwotnej najwyżej o `tolerancja` pikseli. */
export type Uprosc = (punkty: PunktWskaznika[], tolerancja: number) => PunktWskaznika[];

/** `naElementy` zamienia narysowane punkty na punkty gotowych elementów, każdego najwyżej z `NAJWIECEJ_PUNKTOW`. */
export function prowadzenieKreski(
  otoczenie: Otoczenie,
  naElementy: (punkty: PunktWskaznika[], uprosc: Uprosc) => PunktWskaznika[][],
): Narzedzie {
  let id = "";
  let punkty: PunktWskaznika[] = [];
  let pominiety: PunktWskaznika | undefined; // miejsce wskaźnika, gdy jest za blisko ostatniego punktu

  const promien = ({ nacisk }: PunktWskaznika) => promienLinii(otoczenie.styl.grubosc, nacisk);

  const uprosc: Uprosc = (doUproszczenia, tolerancja) =>
    usunZbednePunkty(doUproszczenia, promien, otoczenie.dlugoscNaTablicy(tolerancja));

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
      otoczenie.pokazNaZywo([]);
      const elementy = naElementy(punkty, uprosc).map((punktyElementu, i) =>
        kreskaZPunktow(i === 0 ? id : crypto.randomUUID(), otoczenie.styl, punktyElementu),
      );
      otoczenie.wykonaj(elementy.map((element) => [{ operacja: "dodaj", element }]));
    },
  };
}
