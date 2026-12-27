/** Wygląd narzędzi rysowania: ikony, kolory i zakresy grubości do wyboru oraz styl, z którym każde zaczyna. */
import type { NarzedzieRysowania } from "../tablica/narzedzia";
import { czesciStylu, type Czesci, type StylKsztaltu } from "../tablica/rodzaje/ksztalt";

/** Panel, w którym wybiera się narzędzie rysowania i jego styl. Otwiera go przycisk w pasku. */
export type NazwaPanelu = "rysowanie" | "ksztalty";

/** Ołówek i zakreślacz mają własny styl, a kształty razem z liniami jeden wspólny. */
export type NazwaStylu = "olowek" | "zakreslacz" | "ksztalty";

export const PANELE: Record<NazwaPanelu, { etykieta: string; narzedzia: NarzedzieRysowania[] }> = {
  rysowanie: { etykieta: "Narzędzia rysowania", narzedzia: ["olowek", "zakreslacz"] },
  ksztalty: { etykieta: "Rodzaj i wygląd kształtu", narzedzia: [
    "prostokat", "kolo", "linia", "strzalka", "strzalkaWstecz", "strzalkaObustronna",
  ] },
};

type OpisNarzedzia = {
  nazwa: string;
  ikona: string;
  styl: NazwaStylu;
  /** Ma wnętrze, więc oprócz linii także wypełnienie. */
  figura?: true;
};

export const NARZEDZIA: Record<NarzedzieRysowania, OpisNarzedzia> = {
  olowek: { nazwa: "Ołówek", ikona: "/pencil.svg", styl: "olowek" },
  zakreslacz: { nazwa: "Zakreślacz", ikona: "/zakreslacz.svg", styl: "zakreslacz" },
  prostokat: { nazwa: "Prostokąt", ikona: "/prostokat.svg", styl: "ksztalty", figura: true },
  kolo: { nazwa: "Koło", ikona: "/kolo.svg", styl: "ksztalty", figura: true },
  linia: { nazwa: "Linia", ikona: "/linia.svg", styl: "ksztalty" },
  strzalka: { nazwa: "Strzałka", ikona: "/grot-koniec.svg", styl: "ksztalty" },
  strzalkaWstecz: { nazwa: "Strzałka z grotem na początku", ikona: "/grot-poczatek.svg", styl: "ksztalty" },
  strzalkaObustronna: { nazwa: "Strzałka z dwoma grotami", ikona: "/grot-oba.svg", styl: "ksztalty" },
};

const KOLORY_OLOWKA = [
  { nazwa: "Czarny", kolor: "#000000" },
  { nazwa: "Czerwony", kolor: "#ff0000" },
  { nazwa: "Zielony", kolor: "#00ff00" },
  { nazwa: "Niebieski", kolor: "#0000ff" },
  { nazwa: "Pomarańczowy", kolor: "#ffa500" },
];

export const KOLORY: Record<NazwaStylu, { nazwa: string; kolor: string }[]> = {
  olowek: KOLORY_OLOWKA,
  zakreslacz: [
    { nazwa: "Żółty", kolor: "#ffd500" },
    { nazwa: "Zielony", kolor: "#00c853" },
    { nazwa: "Niebieski", kolor: "#2196f3" },
    { nazwa: "Różowy", kolor: "#ff4081" },
    { nazwa: "Fioletowy", kolor: "#9c4dff" },
  ],
  ksztalty: KOLORY_OLOWKA,
};

/** Jaśniejsze od obrysu w tej samej kolejności, żeby rysunek na nich był czytelny. */
export const KOLORY_WYPELNIENIA = [
  { nazwa: "Szary", kolor: "#cccccc" },
  { nazwa: "Jasnoczerwony", kolor: "#ff9999" },
  { nazwa: "Jasnozielony", kolor: "#99e699" },
  { nazwa: "Jasnoniebieski", kolor: "#99b3ff" },
  { nazwa: "Jasnopomarańczowy", kolor: "#ffd599" },
];

const GRUBOSCI_OLOWKA = { min: 1, max: 20, krok: 1 };

/** Zakres suwaka w jednostkach tablicy. `Styl.grubosc` jest w ich dziesiątych częściach. */
export const GRUBOSCI: Record<NazwaStylu, { min: number; max: number; krok: number }> = {
  olowek: GRUBOSCI_OLOWKA,
  zakreslacz: { min: 8, max: 40, krok: 4 },
  ksztalty: GRUBOSCI_OLOWKA,
};

// Krycie w procentach.
export const STYLE_POCZATKOWE: Record<NazwaStylu, StylKsztaltu> = {
  olowek: { kolor: "#000000", grubosc: 30, krycie: 100 },
  zakreslacz: { kolor: "#ffd500", grubosc: 200, krycie: 40 },
  ksztalty: {
    kolor: "#000000", grubosc: 30, krycie: 100, bezObrysu: false, wypelniony: false, kolorWypelnienia: "#ffd599",
  },
};

/** Kolory tego, co narysuje narzędzie. Sama linia ma zawsze kolor obrysu, także gdy kształty są bez niego. */
export function czesciNarzedzia(narzedzie: NarzedzieRysowania, styl: StylKsztaltu): Czesci {
  return NARZEDZIA[narzedzie].figura ? czesciStylu(styl) : { kolor: styl.kolor };
}

/** Zapis #rrggbb bywa wielkimi i małymi literami. */
export const tenSamKolor = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Kolory bez powtórzeń i braków, w kolejności pierwszego wystąpienia. */
export function rozneKolory(kolory: (string | undefined)[]): string[] {
  return [...new Set(kolory.flatMap((kolor) => (kolor ? [kolor.toLowerCase()] : [])))];
}

/** Tło paska pod ikoną przycisku: po równej części na każdy kolor. */
export function paski(kolory: string[]): string | undefined {
  if (kolory.length < 2) return kolory[0];
  const udzial = 100 / kolory.length;
  const czesci = kolory.map((kolor, i) => `${kolor} ${i * udzial}% ${(i + 1) * udzial}%`);
  return `linear-gradient(to right, ${czesci.join(", ")})`;
}

/** Kolor taki, jaki daje krycie na białym tle. */
export const zKryciem = (kolor: string, krycie: number) => `color-mix(in srgb, ${kolor} ${krycie}%, white)`;
