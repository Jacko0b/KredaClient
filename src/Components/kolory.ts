/** Kolory ołówka do wyboru, razem z grubością i kryciem. Pierwszy jest domyślny. */
import type { Styl } from "../tablica/rodzaje/kreska";

// Grubość w dziesiątych częściach jednostki, krycie w procentach.
export const KOLORY: { nazwa: string; styl: Styl }[] = [
  { nazwa: "Czarny", styl: { kolor: "#000000", grubosc: 30, krycie: 100 } },
  { nazwa: "Czerwony", styl: { kolor: "#ff0000", grubosc: 30, krycie: 100 } },
  { nazwa: "Zielony", styl: { kolor: "#00ff00", grubosc: 30, krycie: 100 } },
  { nazwa: "Niebieski", styl: { kolor: "#0000ff", grubosc: 30, krycie: 100 } },
  { nazwa: "Pomarańczowy", styl: { kolor: "#ffa500", grubosc: 30, krycie: 100 } },
  { nazwa: "Fioletowy półprzezroczysty", styl: { kolor: "#800080", grubosc: 60, krycie: 20 } },
];
