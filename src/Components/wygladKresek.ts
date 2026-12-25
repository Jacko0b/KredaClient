/** Wygląd narzędzi rysowania: ikony, kolory i szerokości do wyboru oraz styl, z którym każde zaczyna. */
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

// Grubość w dziesiątych częściach jednostki, krycie w procentach.
export const SZEROKOSCI_ZAKRESLACZA = [
  { nazwa: "Wąska", grubosc: 120, ikona: "/szerokosc-waska.svg" },
  { nazwa: "Średnia", grubosc: 200, ikona: "/szerokosc-srednia.svg" },
  { nazwa: "Szeroka", grubosc: 320, ikona: "/szerokosc-szeroka.svg" },
];

export const STYLE_POCZATKOWE: Record<NarzedzieRysowania, Styl> = {
  olowek: { kolor: "#000000", grubosc: 30, krycie: 100 },
  zakreslacz: { kolor: "#ffd500", grubosc: 200, krycie: 40 },
};

export const IKONY_RYSOWANIA: Record<NarzedzieRysowania, string> = {
  olowek: "/pencil.svg",
  zakreslacz: "/zakreslacz.svg",
};
