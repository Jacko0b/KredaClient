/**
 * Panel rysowania albo kształtów: wybór narzędzia, grubość jego linii i kolor, a dla prostokąta i koła obrys i wypełnienie.
 * Istnieje tylko, gdy jest otwarty.
 */
import type { NarzedzieRysowania } from "../tablica/narzedzia";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import { Suwak } from "./Suwak";
import { zCzesciami, type Ustawienia } from "./ustawieniaRysowania";
import { WyborKoloru } from "./WyborKoloru";
import { WygladKsztaltu } from "./WygladKsztaltu";
import {
  czesciNarzedzia, GRUBOSCI, KOLORY, NARZEDZIA, PANELE, zKryciem, type NazwaPanelu, type NazwaStylu,
} from "./wygladKresek";

/** Czyja jest grubość i kolor, dla czytnika ekranu. */
const CZEGO: Record<NazwaStylu, string> = { olowek: "ołówka", zakreslacz: "zakreślacza", ksztalty: "obrysu" };

/** Co jest wybrane w jednym panelu, także zamkniętym. */
export type StanPanelu = {
  wybrane: NarzedzieRysowania;
  wybierz: (narzedzie: NarzedzieRysowania) => void;
  /** Styl wybranego narzędzia. */
  styl: Ustawienia;
  zmienStyl: (styl: Ustawienia) => void;
};

export function PanelRysowania({ panel, wybrane, wybierz, styl, zmienStyl }: StanPanelu & { panel: NazwaPanelu }) {
  const nazwaStylu = NARZEDZIA[wybrane].styl;
  const czego = CZEGO[nazwaStylu];
  const figura = NARZEDZIA[wybrane].figura;
  const czesci = czesciNarzedzia(wybrane, styl);
  const uklad = panel === "ksztalty" ? "panel-rysowania panel-ksztaltow" : "panel-rysowania";
  return (
    <div className={`panel panel-przy-pasku ${uklad}`} role="group" aria-label={PANELE[panel].etykieta}>
      <div className="rzad">
        {PANELE[panel].narzedzia.map((narzedzie) => (
          <PrzyciskNarzedzia
            key={narzedzie}
            nazwa={NARZEDZIA[narzedzie].nazwa}
            title={NARZEDZIA[narzedzie].nazwa}
            ikona={NARZEDZIA[narzedzie].ikona}
            wybrany={narzedzie === wybrane}
            onClick={() => wybierz(narzedzie)}
          />
        ))}
        <span className="rozdzielnik" />
        <Suwak
          etykieta={`Grubość ${czego}`}
          {...GRUBOSCI[nazwaStylu]}
          wartosc={styl.grubosc / 10}
          disabled={!czesci.kolor}
          zmien={(grubosc) => zmienStyl({ ...styl, grubosc: grubosc * 10 })}
        />
        {/* Tylko dla oka: wartość czyta już suwak. */}
        <div className="podglad-kreski" aria-hidden="true">
          {czesci.kolor && <span style={{ height: styl.grubosc / 10, backgroundColor: zKryciem(czesci.kolor, styl.krycie) }} />}
        </div>
      </div>
      {figura ? (
        <WygladKsztaltu
          ksztalty={[czesci]}
          styl={styl}
          zmien={(zmiana, wlasny) => zmienStyl({ ...zCzesciami(styl, zmiana(czesci)), ...wlasny })}
        />
      ) : (
        <WyborKoloru
          etykieta={`Kolor ${czego}`}
          kolory={KOLORY[nazwaStylu]}
          wybrany={styl.kolor}
          wlasny={styl.wlasnyKolor}
          krycie={styl.krycie}
          wybierz={(kolor) => zmienStyl({ ...styl, kolor })}
          zmienWlasny={(kolor) => zmienStyl({ ...styl, kolor, wlasnyKolor: kolor })}
        />
      )}
    </div>
  );
}
