/** Test wejścia i wyjścia płótna: ruch wskaźnika wychodzi jako zmiana, a to, co trafi do `Elementy`, jest na tablicy. */
import { afterEach, beforeEach, expect, it, onTestFinished, vi, type Mock } from "vitest";
import { Elementy } from "./elementy";
import { utworzPlotno } from "./plotno";
import { kreskaZPunktow } from "./rodzaje/kreska";

const STYL = { kolor: "#000000", grubosc: 30, krycie: 100 };

function atrapaPlotna() {
  const funkcje = [
    "save", "restore", "setTransform", "beginPath", "rect", "clip", "moveTo", "arc", "fill", "clearRect", "drawImage", "resetTransform",
    "roundRect", "stroke", "setLineDash",
  ] as const;
  const atrapy = Object.fromEntries(funkcje.map((nazwa) => [nazwa, vi.fn()])) as Record<(typeof funkcje)[number], Mock>;
  return { ...atrapy, getTransform: () => ({ a: 0.1 }) };
}
let ctx: ReturnType<typeof atrapaPlotna>;
/** Zgłasza płótnu nowy rozmiar okna, jak przeglądarka. */
let zmienRozmiar: () => void;

// jsdom nie rysuje, nie mierzy elementów i nie przechwytuje wskaźnika.
beforeEach(() => {
  ctx = atrapaPlotna();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
  vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.stubGlobal("ResizeObserver", class {
    constructor(poZmianie: () => void) { zmienRozmiar = poZmianie; }
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", () => new EventTarget());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

let ostatniaKolejnosc = 0;

function przygotuj() {
  const kontener = document.createElement("div");
  kontener.setPointerCapture = vi.fn();
  const wykonaj = vi.fn();
  const poRuchu = vi.fn();
  const poPorzuceniu = vi.fn();
  const poWidoku = vi.fn();
  const poProcencie = vi.fn();
  const poMoznaWrocic = vi.fn();
  const poCzyZaznaczono = vi.fn();
  const poRuszeniuWidoku = vi.fn();
  const elementy = new Elementy();
  const zamknijOtwarte = vi.fn(() => false);
  const sluchacze = { zamknijOtwarte, wykonaj, poRuchu, poPorzuceniu, poWidoku, poRuszeniuWidoku, poProcencie, poMoznaWrocic, poCzyZaznaczono };
  const plotno = utworzPlotno(kontener, elementy, sluchacze);
  const wskaznik = (typ: string, clientX: number, clientY: number, pointerId = 1, pointerType = "mouse") => {
    const opis = { clientX, clientY, pointerId, pointerType };
    kontener.dispatchEvent(new PointerEvent(typ, { ...opis, coalescedEvents: [new PointerEvent(typ, opis)] }));
  };
  const dodajKropke = (id: string, x: number, y: number) =>
    elementy.przyjmij([
      { operacja: "dodaj", element: { ...kreskaZPunktow(id, STYL, [{ x, y }]), kolejnosc: ++ostatniaKolejnosc } },
    ]);
  return { kontener, elementy, ...sluchacze, plotno, wskaznik, dodajKropke };
}

it("zostawiony widok jest od pierwszej chwili na środku okna, w którym się teraz otwiera", () => {
  const kontener = document.createElement("div");
  Object.defineProperty(kontener, "clientWidth", { value: 800 });
  Object.defineProperty(kontener, "clientHeight", { value: 600 });
  const poWidoku = vi.fn();
  const poProcencie = vi.fn();
  const poczatek = { x: 50_000, y: 30_000, przyblizenie: 2 };
  const plotno = utworzPlotno(kontener, new Elementy(), { wykonaj: vi.fn(), poWidoku, poProcencie }, poczatek);
  zmienRozmiar(); // przeglądarka woła to zaraz po rozpoczęciu pilnowania

  expect(poWidoku.mock.calls).toEqual([[{ x0: 48_000, y0: 28_500, x1: 52_000, y1: 31_500, przyblizenie: 2 }]]);
  expect(poProcencie.mock.calls).toEqual([[200]]);
  plotno.usun();
});

it("kreska wychodzi po puszczeniu we współrzędnych tablicy, a drugi palec jej nie przerywa", () => {
  const { plotno, wykonaj, wskaznik } = przygotuj();
  plotno.wybierz("olowek", STYL);

  wskaznik("pointerdown", 10, 20);
  wskaznik("pointerdown", 500, 500, 2);
  wskaznik("pointerup", 500, 500, 2);
  expect(wykonaj).not.toHaveBeenCalled();
  wskaznik("pointerup", 10, 20);

  expect(wykonaj.mock.calls).toEqual([
    [[[{ operacja: "dodaj", element: expect.objectContaining({ x: 100, y: 200, przesuniecia: [], ...STYL }) }]]],
  ]);
});

it("sam ruch, przed naciśnięciem i po puszczeniu, niczego nie rysuje", () => {
  const { plotno, wykonaj, wskaznik } = przygotuj();
  plotno.wybierz("olowek", STYL);

  wskaznik("pointermove", 300, 300);
  expect(requestAnimationFrame).not.toHaveBeenCalled();
  wskaznik("pointerdown", 10, 20);
  wskaznik("pointermove", 30, 20);
  wskaznik("pointerup", 30, 20);
  vi.mocked(requestAnimationFrame).mockClear();
  wskaznik("pointermove", 400, 400);

  expect(requestAnimationFrame).not.toHaveBeenCalled();
  expect(wykonaj.mock.calls).toEqual([
    [[[{ operacja: "dodaj", element: expect.objectContaining({ x: 100, y: 200, przesuniecia: [[200, 0]] }) }]]],
  ]);
});

it("rysowana kreska wychodzi po każdym ruchu, a na końcu pusta lista", () => {
  const { plotno, poRuchu, wskaznik } = przygotuj();
  plotno.wybierz("olowek", STYL);

  wskaznik("pointerdown", 10, 20);
  wskaznik("pointermove", 30, 20);
  expect(poRuchu).toHaveBeenLastCalledWith([expect.objectContaining({ przesuniecia: [[200, 0]] })]);
  wskaznik("pointerup", 30, 20);
  expect(poRuchu).toHaveBeenLastCalledWith([]);
});

it("przyjęty element nie wraca wyjściem, a gumka może go usunąć", () => {
  const { plotno, wykonaj, wskaznik, dodajKropke } = przygotuj();

  dodajKropke("a", 100, 200);
  expect(wykonaj).not.toHaveBeenCalled();
  plotno.wybierz("gumka", STYL);
  wskaznik("pointerdown", 10, 20);
  wskaznik("pointerup", 10, 20);

  expect(wykonaj).toHaveBeenCalledWith([[{ operacja: "usun", id: "a" }]]);
});

it("zmiany po dwóch stronach ekranu nie odświeżają tego, co między nimi", () => {
  const { kontener, dodajKropke } = przygotuj();
  for (const canvas of kontener.querySelectorAll("canvas")) canvas.width = canvas.height = 100;
  const naEkranie = (id: string) => dodajKropke(id, 500, 500);
  const odswiezonoPoKlatce = () => {
    ctx.clearRect.mockClear();
    vi.mocked(requestAnimationFrame).mock.calls.splice(0).forEach(([klatka]) => klatka(0));
    return ctx.clearRect.mock.calls.length;
  };
  dodajKropke("z lewej", -5000, 500);
  dodajKropke("z prawej", 5000, 500);
  naEkranie("widoczna");
  odswiezonoPoKlatce();

  dodajKropke("z lewej", -5000, 500); // ten sam element jeszcze raz prosi o odświeżenie swojego miejsca
  dodajKropke("z prawej", 5000, 500);
  expect(odswiezonoPoKlatce()).toBe(0);

  naEkranie("widoczna");
  expect(odswiezonoPoKlatce()).toBe(1);
});

it("element dotknięty gumką znika w trakcie ruchu, a po drugim palcu wraca i nic nie wychodzi", () => {
  const { kontener, plotno, wykonaj, wskaznik, dodajKropke } = przygotuj();
  for (const canvas of kontener.querySelectorAll("canvas")) canvas.width = canvas.height = 100;
  dodajKropke("a", 100, 200);
  plotno.wybierz("gumka", STYL);
  const kropekPoKlatce = () => {
    ctx.fill.mockClear();
    vi.mocked(requestAnimationFrame).mock.calls.splice(0).forEach(([klatka]) => klatka(0));
    return ctx.fill.mock.calls.length;
  };

  wskaznik("pointerdown", 10, 20, 1, "touch");
  expect(kropekPoKlatce()).toBe(0);
  wskaznik("pointerdown", 50, 50, 2, "touch");
  expect(kropekPoKlatce()).toBe(1);
  wskaznik("pointerup", 10, 20, 1, "touch");
  wskaznik("pointerup", 50, 50, 2, "touch");

  expect(wykonaj).not.toHaveBeenCalled();
});

it("nowy element dorysowuje się raz, bez czyszczenia i rysowania pozostałych, a poza ekranem wcale", () => {
  const { kontener, dodajKropke } = przygotuj();
  for (const canvas of kontener.querySelectorAll("canvas")) canvas.width = canvas.height = 100;

  dodajKropke("a", 0, 0);
  dodajKropke("b", 0, 0);
  dodajKropke("daleka", 90_000, 0);

  expect(ctx.fill).toHaveBeenCalledTimes(2);
  expect(ctx.clearRect).not.toHaveBeenCalled();
});

it("przesunięty obraz trafia na drugie płótno, a ono na miejsce pierwszego", () => {
  const { kontener } = przygotuj();
  const plotna = () => [...kontener.querySelectorAll("canvas")];
  for (const canvas of plotna()) canvas.width = canvas.height = 100;
  const [tlo, gotowe, naZywo] = plotna();

  kontener.dispatchEvent(new WheelEvent("wheel", { deltaX: 30 }));
  vi.mocked(requestAnimationFrame).mock.calls.forEach(([klatka]) => klatka(0));

  expect(ctx.drawImage.mock.calls.map(([zrodlo]) => zrodlo === tlo || zrodlo === gotowe)).toEqual([true, true]);
  expect(plotna()).toHaveLength(4);
  expect(plotna()).not.toContain(tlo);
  expect(plotna()).not.toContain(gotowe);
  expect(plotna()[2]).toBe(naZywo); // pusta warstwa zostaje w spokoju
});

it("po usunięciu nie zostawia warstw i nie reaguje na wskaźnik", () => {
  const { kontener, plotno, wykonaj, wskaznik } = przygotuj();
  plotno.wybierz("olowek", STYL);
  expect(kontener.childElementCount).toBe(5); // cztery warstwy i kursory

  plotno.usun();
  wskaznik("pointerdown", 10, 20);
  wskaznik("pointerup", 10, 20);

  expect(kontener.childElementCount).toBe(0);
  expect(wykonaj).not.toHaveBeenCalled();
});

it("pen, który przy naciśnięciu podaje dokładnie 0,5, nie mierzy nacisku i rysuje całą kreskę jak mysz", () => {
  const { kontener, plotno, wykonaj } = przygotuj();
  plotno.wybierz("olowek", STYL);
  const pen = (typ: string, clientX: number, pressure: number) => {
    const opis = { clientX, clientY: 0, pointerId: 1, pointerType: "pen", pressure };
    kontener.dispatchEvent(new PointerEvent(typ, { ...opis, coalescedEvents: [new PointerEvent(typ, opis)] }));
  };
  const narysuj = (naPoczatku: number, potem: number) => {
    pen("pointerdown", 0, naPoczatku);
    pen("pointermove", 20, potem);
    pen("pointerup", 20, 0);
    return wykonaj.mock.lastCall![0][0][0].element.przesuniecia;
  };

  expect(narysuj(0.5, 0.6)).toEqual([[200, 0]]);
  expect(narysuj(0, 0.5), "zero to lekki nacisk").toEqual([[0, 0, 0], [200, 0, 500]]);
});

it("po drugim palcu kreska przepada, a tablica idzie za środkiem z bieżących miejsc palców", () => {
  const { kontener, plotno, wykonaj } = przygotuj();
  plotno.wybierz("olowek", STYL);
  const palec = (typ: string, pointerId: number, clientX: number) => {
    const opis = { clientX, clientY: 0, pointerId, pointerType: "touch", button: 0, buttons: 1 };
    kontener.dispatchEvent(new PointerEvent(typ, { ...opis, coalescedEvents: [new PointerEvent(typ, opis)] }));
  };
  // Jak przeglądarka: po ruchach poszczególnych palców jedno zdarzenie o wszystkich.
  const ruchPalcow = (...miejsca: [pointerId: number, clientX: number][]) => {
    for (const [pointerId, clientX] of miejsca) palec("pointermove", pointerId, clientX);
    kontener.dispatchEvent(new Event("touchmove"));
  };

  palec("pointerdown", 1, 100);
  palec("pointermove", 1, 300);
  palec("pointerdown", 2, 500);
  ruchPalcow([1, 400], [2, 600]); // środek przesuwa się z 400 na 500, a rozstaw się nie zmienia
  palec("pointerup", 1, 400);
  palec("pointerup", 2, 600);
  expect(wykonaj).not.toHaveBeenCalled();

  palec("pointerdown", 3, 0);
  palec("pointerup", 3, 0);
  expect(wykonaj).toHaveBeenCalledWith([[{ operacja: "dodaj", element: expect.objectContaining({ x: -1000, y: 0 }) }]]);
});

it("przerwana kreska przepada, a reszta ruchu nic nie robi, choć następny rysuje", () => {
  const { plotno, wykonaj, poRuchu, poPorzuceniu, wskaznik } = przygotuj();
  plotno.wybierz("olowek", STYL);
  expect(plotno.trwaZmienianie()).toBe(false);

  wskaznik("pointerdown", 10, 20);
  expect(plotno.trwaZmienianie()).toBe(true);
  const [rysowane] = poRuchu.mock.lastCall!;
  plotno.przerwijZmienianie();
  expect(plotno.trwaZmienianie()).toBe(false);
  expect(poRuchu).toHaveBeenLastCalledWith([]);
  expect(poPorzuceniu).toHaveBeenCalledExactlyOnceWith(rysowane);
  poRuchu.mockClear();
  wskaznik("pointermove", 30, 20);
  wskaznik("pointerup", 30, 20);
  expect(poRuchu).not.toHaveBeenCalled();
  expect(wykonaj).not.toHaveBeenCalled();

  wskaznik("pointerdown", 10, 20);
  wskaznik("pointerup", 10, 20);
  expect(wykonaj).toHaveBeenCalledTimes(1);
  expect(poPorzuceniu, "dokończona kreska nie jest porzucona").toHaveBeenCalledTimes(1);
});

it("przesuwanie widoku nie jest zmienianiem tablicy, więc nie da się go tak przerwać", () => {
  const { plotno, wskaznik } = przygotuj();
  plotno.wybierz("lapka", STYL);

  wskaznik("pointerdown", 10, 20);
  expect(plotno.trwaZmienianie()).toBe(false);
  plotno.przerwijZmienianie();
  expect(vi.mocked(requestAnimationFrame)).not.toHaveBeenCalled();
});

/** Kropka „a” na płótnie 100×100 px, którą narzędzie „Zaznaczanie” właśnie przenosi o 40 px w prawo. */
function przygotujPrzenoszenie() {
  const przygotowane = przygotuj();
  const { kontener, plotno, wskaznik, dodajKropke } = przygotowane;
  for (const canvas of kontener.querySelectorAll("canvas")) canvas.width = canvas.height = 100;
  dodajKropke("a", 200, 200);
  plotno.wybierz("zaznaczanie", STYL);
  wskaznik("pointerdown", 20, 20, 1, "touch");
  wskaznik("pointermove", 60, 20, 1, "touch");
  /** Piksele, w których następna klatka rysuje kropkę, i lewy brzeg ramki. */
  const poKlatce = () => {
    const kropki = new Set<number>();
    ctx.arc.mockImplementation((x: number, _y: number, promien: number) => {
      const [skala, , , , przesuniecie] = ctx.setTransform.mock.lastCall!;
      if (promien === STYL.grubosc / 2) kropki.add(x * skala + przesuniecie);
    });
    ctx.roundRect.mockClear();
    vi.mocked(requestAnimationFrame).mock.calls.splice(0).forEach(([klatka]) => klatka(0));
    return { kropki: [...kropki], ramka: ctx.roundRect.mock.lastCall?.[0] };
  };
  return { ...przygotowane, poKlatce };
}

it("przenoszony element widać tylko w nowym miejscu, razem z ramką, i tylko na tym ekranie", () => {
  const { poKlatce, poRuchu, wykonaj, wskaznik } = przygotujPrzenoszenie();

  expect(poKlatce()).toEqual({ kropki: [60], ramka: 51 });
  expect(poRuchu).not.toHaveBeenCalled();
  expect(wykonaj).not.toHaveBeenCalled();
  wskaznik("pointerup", 60, 20, 1, "touch");

  expect(wykonaj.mock.calls).toEqual([[[[{ operacja: "przesun", id: "a", x: 600, y: 200 }]]]]);
  expect(poRuchu).not.toHaveBeenCalled();
});

it.each<[string, (p: ReturnType<typeof przygotujPrzenoszenie>) => void]>([
  ["Escape", ({ plotno }) => plotno.odznacz()],
  ["„Cofnij”", ({ plotno }) => plotno.przerwijZmienianie()],
  ["drugi palec", ({ wskaznik }) => wskaznik("pointerdown", 90, 90, 2, "touch")],
])("%s w trakcie przenoszenia oddaje element tam, gdzie ktoś go tymczasem przesunął, a ramka zostaje", (_, przerwij) => {
  const przygotowane = przygotujPrzenoszenie();
  const { poKlatce, dodajKropke, wykonaj, wskaznik } = przygotowane;
  dodajKropke("a", 400, 200);
  poKlatce();

  przerwij(przygotowane);

  expect(poKlatce()).toEqual({ kropki: [40], ramka: 31 });
  wskaznik("pointerup", 60, 20, 1, "touch");
  expect(wykonaj).not.toHaveBeenCalled();
});

it("skrót na zaznaczeniu działa dopiero po puszczeniu przenoszonych", () => {
  const { plotno, wykonaj, wskaznik } = przygotujPrzenoszenie();

  plotno.naZaznaczeniu("usunZaznaczone");
  expect(wykonaj).not.toHaveBeenCalled();
  wskaznik("pointerup", 60, 20, 1, "touch");
  wykonaj.mockClear(); // samo przesunięcie

  plotno.naZaznaczeniu("usunZaznaczone");
  expect(wykonaj.mock.calls).toEqual([[[[{ operacja: "usun", id: "a" }]]]]);
});

it("ruch przenoszonych przesuwa gotowy obraz i dorysowuje tylko to, co wychodzi zza ekranu", () => {
  const { poKlatce, dodajKropke, wskaznik } = przygotujPrzenoszenie();
  poKlatce();

  wskaznik("pointermove", 65, 20, 1, "touch");
  expect(poKlatce()).toEqual({ kropki: [], ramka: 56 });
  expect(ctx.drawImage).toHaveBeenLastCalledWith(expect.anything(), 5, 0);

  dodajKropke("cudza", 800, 800);
  poKlatce();
  wskaznik("pointermove", 66, 20, 1, "touch");
  expect(poKlatce().kropki, "cudza zmiana nie rysuje przenoszonych od nowa").toEqual([]);
});

it.each<[string, (p: ReturnType<typeof przygotujPrzenoszenie>) => void]>([
  ["Escape", ({ plotno }) => plotno.odznacz()],
  ["„Cofnij”", ({ plotno }) => plotno.przerwijZmienianie()],
  ["drugi palec", ({ wskaznik }) => wskaznik("pointerdown", 90, 90, 2, "touch")],
])("%s w trakcie ramki oddaje zaznaczenie sprzed niej, także puste", (_, przerwij) => {
  const przygotowane = przygotujPrzenoszenie();
  const { poKlatce, plotno, wskaznik } = przygotowane;
  wskaznik("pointerup", 60, 20, 1, "touch");
  for (const zaznaczona of [true, false]) {
    if (!zaznaczona) plotno.odznacz();
    poKlatce();
    wskaznik("pointerdown", 95, 95, 1, "touch");
    wskaznik("pointermove", 80, 80, 1, "touch");
    ctx.setLineDash.mockClear();
    expect(poKlatce().ramka, "wspólna ramka znika na czas wybierania").toBeUndefined();
    expect(ctx.setLineDash).toHaveBeenCalled();

    przerwij(przygotowane);
    ctx.setLineDash.mockClear();
    expect(poKlatce().ramka).toBe(zaznaczona ? 11 : undefined);
    expect(ctx.setLineDash).not.toHaveBeenCalled();
    wskaznik("pointerup", 80, 80, 1, "touch");
    wskaznik("pointerup", 90, 90, 2, "touch");
  }
});

it("Escape poza przenoszeniem i wybór innego narzędzia odznaczają, a w trakcie rysowania Escape nic nie robi", () => {
  const { poKlatce, plotno, wykonaj, wskaznik, elementy } = przygotujPrzenoszenie();
  plotno.wybierz("olowek", STYL); // zmiana narzędzia w trakcie ruchu
  expect(poKlatce()).toEqual({ kropki: [20], ramka: undefined });
  wskaznik("pointerup", 60, 20, 1, "touch");
  expect(wykonaj).not.toHaveBeenCalled();

  wskaznik("pointerdown", 50, 50);
  plotno.odznacz();
  wskaznik("pointerup", 50, 50);
  expect(wykonaj, "kreska powstała mimo Escape").toHaveBeenCalledTimes(1);

  plotno.wybierz("zaznaczanie", STYL);
  wskaznik("pointerdown", 20, 20);
  wskaznik("pointerup", 20, 20);
  expect(poKlatce().ramka).toBe(11);
  plotno.odznacz();
  expect(poKlatce().ramka).toBeUndefined();
  expect(elementy.znajdz("a")).not.toBeNull();
});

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

/** Płótno z otwartym panelem: pierwsze naciśnięcie go zamyka. */
function przygotujZamykajace(narzedzie: "olowek" | "gumka" = "olowek") {
  const przygotowane = przygotuj();
  przygotowane.zamknijOtwarte.mockReturnValueOnce(true);
  przygotowane.plotno.wybierz(narzedzie, STYL);
  return przygotowane;
}

it("naciśnięcie zamykające rusza narzędzie dopiero dalej niż 5 px, a kreska zaczyna się w miejscu naciśnięcia", () => {
  const { wykonaj, poRuchu, wskaznik } = przygotujZamykajace();

  wskaznik("pointerdown", 10, 20);
  wskaznik("pointermove", 10, 25);
  expect(poRuchu).not.toHaveBeenCalled();
  wskaznik("pointermove", 16, 20);
  wskaznik("pointermove", 10, 20); // powrót na start niczego nie odwołuje
  wskaznik("pointerup", 10, 20);

  expect(wykonaj.mock.calls).toEqual([
    [[[{ operacja: "dodaj", element: expect.objectContaining({ x: 100, y: 200, przesuniecia: [[0, 50], [60, -50], [-60, 0]] }) }]]],
  ]);
});

it("kliknięcie zamykające nic nie robi, a następne stawia kropkę", () => {
  const { wykonaj, poRuchu, wskaznik } = przygotujZamykajace();

  wskaznik("pointerdown", 10, 20);
  wskaznik("pointermove", 13, 24);
  wskaznik("pointerup", 13, 24);
  expect(poRuchu).not.toHaveBeenCalled();
  expect(wykonaj).not.toHaveBeenCalled();
  wskaznik("pointerdown", 10, 20);
  wskaznik("pointerup", 10, 20);

  expect(wykonaj).toHaveBeenCalledTimes(1);
});

it("kliknięcie, które zabiera fokus z pola do pisania, nie zostawia kropki", () => {
  const { plotno, wykonaj, wskaznik } = przygotuj();
  plotno.wybierz("olowek", STYL);
  const pole = document.body.appendChild(document.createElement("input"));
  onTestFinished(() => pole.remove());
  pole.focus();

  wskaznik("pointerdown", 10, 20);
  wskaznik("pointerup", 10, 20);

  expect(wykonaj).not.toHaveBeenCalled();
});

it("kliknięcie zamykające gumką niczego nie kasuje", () => {
  const { wykonaj, wskaznik, dodajKropke } = przygotujZamykajace("gumka");
  dodajKropke("a", 100, 200);

  wskaznik("pointerdown", 10, 20);
  wskaznik("pointerup", 10, 20);

  expect(wykonaj).not.toHaveBeenCalled();
});

it.each<[string, (p: ReturnType<typeof przygotujZamykajace>) => void]>([
  ["drugi palec", ({ wskaznik }) => wskaznik("pointerdown", 90, 90, 2, "touch")],
  ["przerwanie przez system", ({ wskaznik }) => wskaznik("pointercancel", 10, 20, 1, "touch")],
  ["„Cofnij”", ({ plotno }) => plotno.przerwijZmienianie()],
])("%s przed progiem porzuca naciśnięcie zamykające", (_, przerwij) => {
  const przygotowane = przygotujZamykajace();
  const { wykonaj, wskaznik } = przygotowane;
  wskaznik("pointerdown", 10, 20, 1, "touch");

  przerwij(przygotowane);
  wskaznik("pointermove", 60, 20, 1, "touch");
  wskaznik("pointerup", 60, 20, 1, "touch");

  expect(wykonaj).not.toHaveBeenCalled();
});

it("o zaznaczeniu słychać tylko przy zmianie: po puszczeniu ramki, raz przy przenoszeniu i wcale przy powieleniu", () => {
  const { plotno, elementy, wykonaj, poCzyZaznaczono, wskaznik, dodajKropke } = przygotuj();
  wykonaj.mockImplementation(([zmiany]) => elementy.wykonaj({ id: crypto.randomUUID(), zmiany }));
  dodajKropke("a", 500, 500);
  dodajKropke("b", 700, 500);
  plotno.wybierz("zaznaczanie", STYL);

  wskaznik("pointerdown", 10, 10);
  wskaznik("pointermove", 90, 90);
  expect(poCzyZaznaczono, "ramka jeszcze trwa").not.toHaveBeenCalled();
  wskaznik("pointerup", 90, 90);
  wskaznik("pointerdown", 60, 50);
  wskaznik("pointermove", 60, 80);
  wskaznik("pointerup", 60, 80);
  plotno.naZaznaczeniu("powiel");
  expect(poCzyZaznaczono.mock.calls).toEqual([[true]]);

  plotno.naZaznaczeniu("usunZaznaczone");
  expect(poCzyZaznaczono.mock.calls).toEqual([[true], [false]]);
  plotno.usun();
});
