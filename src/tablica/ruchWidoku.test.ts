/** Testy ruchu widoku na całym płótnie: skok do obszaru, „Wróć” i prowadzenie, także w trakcie ruchu wskaźnikiem. */
import { expect, it, onTestFinished, vi } from "vitest";
import { przygotuj, STYL, udawajPrzegladarke, zmienRozmiar } from "./plotno.atrapa";

udawajPrzegladarke();

/** Płótno 100×100 px z zegarem, który przesuwa też klatki. */
function przygotujPrzejscie() {
  vi.useFakeTimers();
  onTestFinished(() => void vi.useRealTimers());
  const przygotowane = przygotuj();
  const ustawBok = (piksele: number) => {
    for (const bok of ["clientWidth", "clientHeight"]) {
      Object.defineProperty(przygotowane.kontener, bok, { value: piksele, configurable: true });
    }
  };
  ustawBok(100);
  const obszar = (x: number) => ({ x0: x, y0: 0, x1: x + 500, y1: 500, przyblizenie: 2 }); // przy 200%
  return { ...przygotowane, obszar, ustawBok };
}

it("o obszar celu prosi od razu, o miejsca po drodze wcale, a procent podaje raz, na końcu", () => {
  const { plotno, poWidoku, poProcencie, obszar } = przygotujPrzejscie();

  expect(plotno.pokazObszar(obszar(2000))).toBe(true);
  expect(poWidoku.mock.calls).toEqual([[obszar(2000)]]);
  vi.advanceTimersByTime(200);
  expect(poWidoku).toHaveBeenCalledTimes(1);
  expect(poProcencie).not.toHaveBeenCalled();
  vi.advanceTimersByTime(200);

  expect(poWidoku.mock.calls).toEqual([[obszar(2000)], [obszar(2000)]]);
  expect(poProcencie.mock.calls).toEqual([[200]]);
});

it("naciśnięcie w trakcie przejścia zatrzymuje je, a kreska zaczyna się pod wskaźnikiem", () => {
  const { plotno, wykonaj, poWidoku, wskaznik, obszar } = przygotujPrzejscie();
  plotno.wybierz("olowek", STYL);
  plotno.pokazObszar(obszar(2000));
  vi.advanceTimersByTime(100);

  wskaznik("pointerdown", 0, 0);
  const { x0 } = poWidoku.mock.lastCall![0];
  expect(x0).toBeGreaterThan(0);
  expect(x0).toBeLessThan(2000);
  vi.advanceTimersByTime(1000);
  wskaznik("pointerup", 0, 0);

  expect(poWidoku).toHaveBeenCalledTimes(2);
  // Ogłoszony obszar jest zaokrąglony do pikseli ekranu, a miejsce kreski nie.
  expect(Math.abs(wykonaj.mock.lastCall![0][0][0].element.x - x0)).toBeLessThanOrEqual(5);
});

it.each<[string, (p: ReturnType<typeof przygotujPrzejscie>) => void]>([
  ["kółko", ({ kontener }) => kontener.dispatchEvent(new WheelEvent("wheel", { deltaX: 0 }))],
  ["„Przybliż”", ({ plotno }) => plotno.przyblizKrokiem(1)],
  ["usunięcie płótna", ({ plotno }) => plotno.usun()],
])("%s zatrzymuje przejście", (_, zrob) => {
  const przygotowane = przygotujPrzejscie();
  const { plotno, poWidoku, obszar } = przygotowane;
  plotno.pokazObszar(obszar(2000));
  vi.advanceTimersByTime(100);

  zrob(przygotowane);
  poWidoku.mockClear();
  vi.advanceTimersByTime(1000);

  expect(poWidoku).not.toHaveBeenCalled();
});

it("w trakcie kreski nie przechodzi, także po jej puszczeniu", () => {
  const { plotno, wykonaj, poWidoku, wskaznik, obszar } = przygotujPrzejscie();
  plotno.wybierz("olowek", STYL);

  wskaznik("pointerdown", 0, 0);
  expect(plotno.pokazObszar(obszar(2000))).toBe(false);
  wskaznik("pointermove", 20, 0);
  wskaznik("pointerup", 20, 0);
  vi.advanceTimersByTime(1000);

  expect(poWidoku).not.toHaveBeenCalled();
  expect(wykonaj.mock.lastCall![0][0][0].element).toMatchObject({ x: 0, y: 0, przesuniecia: [[200, 0]] });
});

it("po dwóch skokach „wroc” oddaje dokładnie widok sprzed pierwszego i nie ma już dokąd wracać", () => {
  const { plotno, poWidoku, poProcencie, poMoznaWrocic, kontener, obszar } = przygotujPrzejscie();
  kontener.dispatchEvent(new WheelEvent("wheel", { deltaX: 37, deltaY: 11 }));
  const przedSkokiem = poWidoku.mock.lastCall![0];

  plotno.pokazObszar(obszar(2000));
  vi.advanceTimersByTime(100); // drugi skok w trakcie pierwszego
  plotno.pokazObszar(obszar(5000));
  vi.advanceTimersByTime(1000);
  expect(plotno.wroc()).toBe(true);
  vi.advanceTimersByTime(1000);

  expect(poWidoku.mock.lastCall![0]).toEqual(przedSkokiem);
  expect(poProcencie.mock.lastCall).toEqual([100]);
  expect(poMoznaWrocic.mock.calls).toEqual([[true], [false]]);
  expect(plotno.wroc()).toBe(false);
});

it("skok i powrót w trakcie kreski nic nie robią i nie zmieniają tego, dokąd da się wrócić", () => {
  const { plotno, poMoznaWrocic, wskaznik, obszar } = przygotujPrzejscie();
  plotno.wybierz("olowek", STYL);

  wskaznik("pointerdown", 0, 0);
  plotno.pokazObszar(obszar(2000));
  expect(poMoznaWrocic).not.toHaveBeenCalled();
  wskaznik("pointerup", 0, 0);

  plotno.pokazObszar(obszar(2000));
  wskaznik("pointerdown", 0, 0);
  expect(plotno.wroc()).toBe(false);
  wskaznik("pointerup", 0, 0);

  expect(poMoznaWrocic.mock.calls).toEqual([[true]]);
});

it("prowadzony widok dochodzi do obszaru, a kolejny dogania po równo w 150 ms i od razu podaje procent", () => {
  const { plotno, poWidoku, poProcencie, poRuszeniuWidoku, obszar } = przygotujPrzejscie();

  plotno.prowadz(obszar(2000));
  expect(poWidoku.mock.calls).toEqual([[obszar(2000)]]);
  expect(poProcencie.mock.calls).toEqual([[200]]);
  vi.advanceTimersByTime(400);
  poWidoku.mockClear();

  plotno.prowadz(obszar(3000));
  vi.advanceTimersByTime(80);
  plotno.prowadz(null);
  const [[cel], [tutaj]] = poWidoku.mock.calls;
  expect(cel).toEqual(obszar(3000));
  expect(tutaj.x0, "w połowie czasu jest około połowy drogi").toBeGreaterThan(2350);
  expect(tutaj.x0).toBeLessThan(2650);
  vi.advanceTimersByTime(1000);

  expect(poWidoku, "zatrzymany zostaje w miejscu").toHaveBeenCalledTimes(2);
  expect(poRuszeniuWidoku).not.toHaveBeenCalled();
});

it("ten sam obszar nie zaczyna przejścia od nowa, ani w drodze, ani u celu", () => {
  const { plotno, poWidoku, obszar } = przygotujPrzejscie();

  plotno.prowadz(obszar(2000));
  vi.advanceTimersByTime(200);
  plotno.prowadz(obszar(2000));
  vi.advanceTimersByTime(200);
  plotno.prowadz(obszar(2000));

  expect(poWidoku.mock.calls, "początek i koniec jednego przejścia").toEqual([[obszar(2000)], [obszar(2000)]]);
});

it("po zmianie rozmiaru okna prowadzony widok znów mieści cały obszar", () => {
  const { plotno, poWidoku, poProcencie, obszar, ustawBok } = przygotujPrzejscie();
  plotno.prowadz(obszar(2000));
  vi.advanceTimersByTime(400);

  ustawBok(150);
  zmienRozmiar();
  vi.advanceTimersByTime(400);

  expect(poWidoku.mock.lastCall).toEqual([{ ...obszar(2000), przyblizenie: 3 }]); // to samo miejsce w większym oknie
  expect(poProcencie.mock.calls).toEqual([[200], [300]]);
});

it("w trakcie kreski prowadzony widok stoi, a po jej puszczeniu dogania ostatni obszar", () => {
  const { plotno, wykonaj, poWidoku, wskaznik, obszar } = przygotujPrzejscie();
  plotno.wybierz("olowek", STYL);

  wskaznik("pointerdown", 0, 0);
  plotno.prowadz(obszar(2000));
  plotno.prowadz(obszar(3000));
  vi.advanceTimersByTime(1000);
  expect(poWidoku).not.toHaveBeenCalled();
  wskaznik("pointerup", 0, 0);
  vi.advanceTimersByTime(1000);

  expect(wykonaj.mock.lastCall![0][0][0].element).toMatchObject({ x: 0, y: 0 });
  expect(poWidoku.mock.calls).toEqual([[obszar(3000)], [obszar(3000)]]);
});

it("łapka naciśnięta bez ruchu nie jest ruszeniem widoku, a przesunięta jest, zanim wyjdzie nowy obszar", () => {
  const { kontener, plotno, poWidoku, poRuszeniuWidoku } = przygotujPrzejscie();
  plotno.wybierz("lapka", STYL);
  const mysz = (typ: string, clientX: number) =>
    kontener.dispatchEvent(new PointerEvent(typ, { clientX, clientY: 0, pointerId: 1, pointerType: "mouse", buttons: 1 }));

  mysz("pointerdown", 50);
  mysz("pointermove", 50);
  expect(poRuszeniuWidoku).not.toHaveBeenCalled();
  mysz("pointermove", 40);

  expect(poRuszeniuWidoku).toHaveBeenCalledTimes(1);
  expect(poRuszeniuWidoku.mock.invocationCallOrder[0]).toBeLessThan(poWidoku.mock.invocationCallOrder[0]);
});

it.each<[string, (p: ReturnType<typeof przygotujPrzejscie>) => void]>([
  ["kółko", ({ kontener }) => kontener.dispatchEvent(new WheelEvent("wheel", { deltaX: 5 }))],
  ["kółko z Ctrl", ({ kontener }) => kontener.dispatchEvent(new WheelEvent("wheel", { deltaY: 5, ctrlKey: true }))],
  ["„Przybliż”", ({ plotno }) => plotno.przyblizKrokiem(1)],
  ["skok", ({ plotno, obszar }) => plotno.pokazObszar(obszar(9000))],
  ["„Wróć”", ({ plotno }) => plotno.wroc()],
])("%s to ruszenie widoku przez osobę", (_, zrob) => {
  const przygotowane = przygotujPrzejscie();
  przygotowane.plotno.prowadz(przygotowane.obszar(2000));
  vi.advanceTimersByTime(400);

  zrob(przygotowane);

  expect(przygotowane.poRuszeniuWidoku).toHaveBeenCalledTimes(1);
});

it("„wroc” oddaje widok sprzed prowadzenia, choćby obszarów było wiele", () => {
  const { plotno, poWidoku, poMoznaWrocic, obszar } = przygotujPrzejscie();
  plotno.prowadz(obszar(2000));
  vi.advanceTimersByTime(400);
  plotno.prowadz(obszar(3000));
  plotno.prowadz(null);

  expect(plotno.wroc()).toBe(true);
  vi.advanceTimersByTime(400);

  expect(poWidoku.mock.lastCall![0]).toMatchObject({ x0: 0, x1: 1000 });
  expect(poMoznaWrocic.mock.calls).toEqual([[true], [false]]);
});
