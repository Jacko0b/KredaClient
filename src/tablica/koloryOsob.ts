/** Barwy osób na tablicy. Który numer ma kto, rozstrzyga serwer, więc wszyscy widzą to samo. */

// Każda ma z bielą kontrast co najmniej 4,8:1, a pomarańczowy i żółty są zajęte przez przyciski.
const KOLORY = [
  "#1565c0",
  "#c62828",
  "#2e7d32",
  "#7b1fa2",
  "#007a87",
  "#7a4a2a",
  "#d01c9c",
  "#7d6b00",
  "#1a237e",
  "#5c6670",
];

export const kolorOsoby = (numer: number) => KOLORY[numer % KOLORY.length];
