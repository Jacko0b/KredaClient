/** Panel rysowania: wybór Ołówka albo Zakreślacza oraz grubość i kolor wybranego. Istnieje tylko, gdy jest otwarty. */
import type { NarzedzieRysowania } from "../tablica/narzedzia";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import { Suwak } from "./Suwak";
import type { Ustawienia } from "./ustawieniaRysowania";
import { WyborKoloru } from "./WyborKoloru";
import { GRUBOSCI, IKONY_RYSOWANIA, KOLORY, zKryciem } from "./wygladKresek";

const NARZEDZIA: Record<NarzedzieRysowania, { nazwa: string; czego: string }> = {
  olowek: { nazwa: "Ołówek", czego: "ołówka" },
  zakreslacz: { nazwa: "Zakreślacz", czego: "zakreślacza" },
};

export type Rysowanie = {
  wybrane: NarzedzieRysowania;
  wybierz: (narzedzie: NarzedzieRysowania) => void;
  /** Styl wybranego narzędzia. */
  styl: Ustawienia;
  zmienStyl: (styl: Ustawienia) => void;
};

export function PanelRysowania({ wybrane, wybierz, styl, zmienStyl }: Rysowanie) {
  const { czego } = NARZEDZIA[wybrane];
  return (
    <div className="panel panel-przy-pasku panel-rysowania" role="group" aria-label="Narzędzia rysowania">
      <div className="rzad">
        {(Object.keys(NARZEDZIA) as NarzedzieRysowania[]).map((narzedzie) => (
          <PrzyciskNarzedzia
            key={narzedzie}
            nazwa={NARZEDZIA[narzedzie].nazwa}
            ikona={IKONY_RYSOWANIA[narzedzie]}
            wybrany={narzedzie === wybrane}
            onClick={() => wybierz(narzedzie)}
          />
        ))}
        <span className="rozdzielnik" />
        <Suwak
          etykieta={`Grubość ${czego}`}
          {...GRUBOSCI[wybrane]}
          wartosc={styl.grubosc / 10}
          zmien={(grubosc) => zmienStyl({ ...styl, grubosc: grubosc * 10 })}
        />
        {/* Tylko dla oka: wartość czyta już suwak. */}
        <div className="podglad-kreski" aria-hidden="true">
          <span style={{ height: styl.grubosc / 10, backgroundColor: zKryciem(styl.kolor, styl.krycie) }} />
        </div>
      </div>
      <WyborKoloru
        etykieta={`Kolor ${czego}`}
        kolory={KOLORY[wybrane]}
        wybrany={styl.kolor}
        wlasny={styl.wlasnyKolor}
        krycie={styl.krycie}
        wybierz={(kolor) => zmienStyl({ ...styl, kolor })}
        zmienWlasny={(kolor) => zmienStyl({ ...styl, kolor, wlasnyKolor: kolor })}
      />
    </div>
  );
}
