/** Testy oczyszczania tekstu wpisywanego do pola: znaki sterujące, końce wierszy i limit liczony w znakach Unicode. */
import { expect, it } from "vitest";
import { NAJWIECEJ_ZNAKOW, oczyszczony, uciety, wolneZnaki } from "./oczyszczanie";

it("zostawia polskie litery, emoji i HTML, a zmienia tylko znaki sterujące", () => {
  const tekst = "Zażółć <b>gęślą</b> 👩🏽‍🚀\n  jaźń";
  expect(oczyszczony(tekst)).toBe(tekst);
  expect(oczyszczony("a\r\nb\rc\u2028d\u2029e")).toBe("a\nb\nc\nd\ne");
  expect(oczyszczony("a\tb\u0000c\u0007d\u007fe\u0085f")).toBe("a    bcdef");
});

it("limit liczy emoji jako jeden znak i go nie rozcina", () => {
  expect(uciety("a😀b", 2)).toBe("a😀");
  expect(uciety("a😀b", 3)).toBe("a😀b");
  expect(uciety("abc", 0)).toBe("");
  expect(wolneZnaki("😀".repeat(NAJWIECEJ_ZNAKOW - 1))).toBe(1);
  expect(wolneZnaki("a".repeat(NAJWIECEJ_ZNAKOW + 5))).toBe(0);
});
