/** Testy kolorów tego, co narysuje narzędzie: linia ma je także wtedy, gdy kształty są bez obrysu. */
import { expect, it } from "vitest";
import { czesciNarzedzia } from "./wygladKresek";

it("bez obrysu prostokąt ma samo wypełnienie, a linia i strzałka zachowują kolor", () => {
  const styl = {
    kolor: "#ff0000", grubosc: 30, krycie: 100, bezObrysu: true, wypelniony: true, kolorWypelnienia: "#ffd599",
  };

  expect(czesciNarzedzia("prostokat", styl)).toEqual({ wypelnienie: "#ffd599" });
  expect(czesciNarzedzia("linia", styl)).toEqual({ kolor: "#ff0000" });
  expect(czesciNarzedzia("strzalka", styl)).toEqual({ kolor: "#ff0000" });
});
