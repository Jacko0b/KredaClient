/**
 * Obrys i wypełnienie: przełącznik i kolory każdej części. Wspólne dla panelu kształtów, gdzie pokazuje następny kształt,
 * i panelu zaznaczenia, gdzie pokazuje wszystkie zaznaczone naraz.
 */
import type { Ref } from "react";
import type { ZmianaCzesci } from "../tablica/dzialaniaNaZaznaczeniu";
import type { Czesci } from "../tablica/rodzaje/ksztalt";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import type { Ustawienia } from "./ustawieniaRysowania";
import { WyborKoloru } from "./WyborKoloru";
import { KOLORY, KOLORY_WYPELNIENIA, paski, rozneKolory } from "./wygladKresek";

const NIE_DA_SIE_WYLACZYC = "Kształt musi mieć obrys albo wypełnienie";

/** `zapamietany` i `wlasny` to pola ustawień z kolorami tej części. */
const WIERSZE = [
  {
    czesc: "kolor", druga: "wypelnienie", nazwa: "Obrys", ikona: "/obrys.svg", etykieta: "Kolor obrysu",
    kolory: KOLORY.ksztalty, zapamietany: "kolor", wlasny: "wlasnyKolor",
  },
  {
    czesc: "wypelnienie", druga: "kolor", nazwa: "Wypełnienie", ikona: "/wypelnienie.svg", etykieta: "Kolor wypełnienia",
    kolory: KOLORY_WYPELNIENIA, zapamietany: "kolorWypelnienia", wlasny: "wlasnyKolorWypelnienia",
  },
] as const;

type Props = {
  ref?: Ref<HTMLDivElement>;
  /** Od najniższego. Co najmniej jeden. */
  ksztalty: Czesci[];
  styl: Ustawienia;
  /** `wlasny` to kolor z okna wyboru do zapamiętania w ustawieniach. */
  zmien: (zmiana: ZmianaCzesci, wlasny?: Partial<Ustawienia>) => void;
  poZatwierdzeniu?: boolean;
};

export function WygladKsztaltu({ ref, ksztalty, styl, zmien, poZatwierdzeniu }: Props) {
  return (
    <div ref={ref} className="wyglad-ksztaltu">
      {WIERSZE.map(({ czesc, druga, nazwa, ikona, etykieta, kolory, zapamietany, wlasny }) => {
        const wszystkie = ksztalty.every((ksztalt) => ksztalt[czesc]);
        const obecne = rozneKolory(ksztalty.map((ksztalt) => ksztalt[czesc]));
        // Wyłączenie zostawiłoby bez niczego kształt, który nie ma drugiej części.
        const ostatnia = wszystkie && ksztalty.some((ksztalt) => !ksztalt[druga]);
        const ustaw = (kolor: string) => (dotad: Czesci) => ({ ...dotad, [czesc]: kolor });
        const przelacz: ZmianaCzesci = (dotad) => ({
          ...dotad,
          [czesc]: wszystkie ? undefined : (dotad[czesc] ?? styl[zapamietany]),
        });
        return (
          <div className="rzad" key={czesc}>
            <PrzyciskNarzedzia
              nazwa={nazwa}
              title={ostatnia ? NIE_DA_SIE_WYLACZYC : nazwa}
              opis={ostatnia ? NIE_DA_SIE_WYLACZYC : undefined}
              ikona={ikona}
              kolor={paski(obecne.slice(0, 3))}
              wybrany={wszystkie || (obecne.length > 0 ? "mixed" : false)}
              niedostepny={ostatnia}
              onClick={() => zmien(przelacz)}
            />
            <WyborKoloru
              etykieta={etykieta}
              kolory={kolory}
              wybrany={wszystkie && obecne.length === 1 ? obecne[0] : undefined}
              opis={obecne.length > 1 ? "różne kolory" : undefined}
              wlasny={styl[wlasny]}
              poZatwierdzeniu={poZatwierdzeniu}
              wybierz={(kolor) => zmien(ustaw(kolor))}
              zmienWlasny={(kolor) => zmien(ustaw(kolor), { [wlasny]: kolor })}
            />
          </div>
        );
      })}
    </div>
  );
}
