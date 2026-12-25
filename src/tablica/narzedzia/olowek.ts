/** Ołówek: pokazuje kreskę w trakcie rysowania, a po puszczeniu dodaje ją do tablicy bez zbędnych punktów. */
import { kreska, kreskaZPunktow, promienLinii } from "../rodzaje/kreska";
import { usunZbednePunkty } from "../uproszczenie";
import type { Narzedzie, Otoczenie, PunktWskaznika } from "./narzedzie";

const TOLERANCJA = 0.2; // o tyle pikseli może przesunąć się brzeg linii po usunięciu punktów

/**
 * Dłuższa kreska dzieli się na kilka. Protokół dopuszcza 5000 przesunięć, ale cała wiadomość ma najwyżej 64 KB,
 * a jedno przesunięcie z naciskiem zajmuje w niej do 21 bajtów.
 */
export const NAJWIECEJ_PUNKTOW = 3000;

export function olowek(otoczenie: Otoczenie): Narzedzie {
  let id = "";
  let punkty: PunktWskaznika[] = [];

  /** Od nowa rysuje się tylko dorysowana końcówka, więc długa kreska nie zwalnia. */
  function pokaz(koncowka: PunktWskaznika[]) {
    const zmieniony = kreska.obrys(kreskaZPunktow(id, otoczenie.styl, koncowka));
    otoczenie.pokazNaZywo([kreskaZPunktow(id, otoczenie.styl, punkty)], zmieniony);
  }

  return {
    nacisnieto(punkt) {
      id = crypto.randomUUID();
      punkty = [punkt];
      pokaz(punkty);
    },
    przesunieto(nowe) {
      const koncowka = [punkty[punkty.length - 1], ...nowe];
      punkty.push(...nowe);
      pokaz(koncowka);
    },
    puszczono() {
      const potrzebne = usunZbednePunkty(
        punkty,
        ({ nacisk }) => promienLinii(otoczenie.styl.grubosc, nacisk),
        otoczenie.dlugoscNaTablicy(TOLERANCJA),
      );
      otoczenie.pokazNaZywo([]);
      const czesci = podziel(potrzebne).map((czesc, i) =>
        kreskaZPunktow(i === 0 ? id : crypto.randomUUID(), otoczenie.styl, czesc),
      );
      otoczenie.wykonaj(czesci.map((element) => [{ operacja: "dodaj", element }]));
    },
  };
}

/** Każda następna część zaczyna się w ostatnim punkcie poprzedniej, więc linia nie ma przerw. */
function podziel(punkty: PunktWskaznika[]): PunktWskaznika[][] {
  const czesci = [punkty.slice(0, NAJWIECEJ_PUNKTOW)];
  for (let i = NAJWIECEJ_PUNKTOW; i < punkty.length; i += NAJWIECEJ_PUNKTOW - 1) {
    czesci.push(punkty.slice(i - 1, i - 1 + NAJWIECEJ_PUNKTOW));
  }
  return czesci;
}
