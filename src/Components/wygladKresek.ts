/** Wygląd narzędzi rysowania: ikony, kolory i zakresy grubości do wyboru oraz styl, z którym każde zaczyna. */
import type { NarzedzieRysowania } from "../tablica/narzedzia";
import type { Styl } from "../tablica/rodzaje/kreska";

export const KOLORY: Record<NarzedzieRysowania, { nazwa: string; kolor: string }[]> = {
  olowek: [
    { nazwa: "Czarny", kolor: "#000000" },
    { nazwa: "Czerwony", kolor: "#ff0000" },
    { nazwa: "Zielony", kolor: "#00ff00" },
    { nazwa: "Niebieski", kolor: "#0000ff" },
    { nazwa: "Pomarańczowy", kolor: "#ffa500" },
  ],
  zakreslacz: [
    { nazwa: "Żółty", kolor: "#ffd500" },
    { nazwa: "Zielony", kolor: "#00c853" },
    { nazwa: "Niebieski", kolor: "#2196f3" },
    { nazwa: "Różowy", kolor: "#ff4081" },
    { nazwa: "Fioletowy", kolor: "#9c4dff" },
  ],
};

/** Zakres suwaka w jednostkach tablicy. `Styl.grubosc` jest w ich dziesiątych częściach. */
export const GRUBOSCI: Record<NarzedzieRysowania, { min: number; max: number; krok: number }> = {
  olowek: { min: 1, max: 20, krok: 1 },
  zakreslacz: { min: 8, max: 40, krok: 4 },
};

// Krycie w procentach.
export const STYLE_POCZATKOWE: Record<NarzedzieRysowania, Styl> = {
  olowek: { kolor: "#000000", grubosc: 30, krycie: 100 },
  zakreslacz: { kolor: "#ffd500", grubosc: 200, krycie: 40 },
};

export const IKONY_RYSOWANIA: Record<NarzedzieRysowania, string> = {
  olowek: "/pencil.svg",
  zakreslacz: "/zakreslacz.svg",
};

/** Kolor taki, jaki daje krycie na białym tle panelu. */
/** Zapis #rrggbb bywa wielkimi i małymi literami. */
export const tenSamKolor = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export const zKryciem = (kolor: string, krycie: number) => `color-mix(in srgb, ${kolor} ${krycie}%, white)`;
