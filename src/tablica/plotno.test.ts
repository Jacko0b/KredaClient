/** Test wejścia i wyjścia płótna: ruch wskaźnika wychodzi jako zmiana, a to, co trafi do `Elementy`, jest na tablicy. */
import { expect, it, onTestFinished, vi } from "vitest";
import { Elementy } from "./elementy";
import { utworzPlotno } from "./plotno";
import { ctx, przygotuj, STYL, udawajPrzegladarke, zmienRozmiar } from "./plotno.atrapa";
import type { ElementTablicy } from "./rodzaje";
import { kreskaZPunktow } from "./rodzaje/kreska";
import { ksztaltMiedzy } from "./rodzaje/ksztalt";
import { strzalkaMiedzy, type Groty } from "./rodzaje/strzalka";

udawajPrzegladarke();

it("zostawiony widok jest od pierwszej chwili na środku okna, w którym się teraz otwiera", () => {
  const kontener = document.createElement("div");
  Object.defineProperty(kontener, "clientWidth", { value: 800 });
  Object.defineProperty(kontener, "clientHeight", { value: 600 });
  const poWidoku = vi.fn();
  const poProcencie = vi.fn();
  const poczatek = { x: 50_000, y: 30_000, przyblizenie: 2 };
  const plotno = utworzPlotno(kontener, new Elementy(), { pobierzObraz: vi.fn(), wykonaj: vi.fn(), poWidoku, poProcencie }, poczatek);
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

it("strzałkę, którą ktoś przypina i odpina, gdy trzymam jej cel w nowym miejscu, widać raz", () => {
  const { kontener, elementy, plotno, wskaznik } = przygotuj();
  for (const canvas of kontener.querySelectorAll("canvas")) canvas.width = canvas.height = 100;
  const cel = ksztaltMiedzy("cel", "prostokat", STYL, { x: 100, y: 100 }, { x: 300, y: 300 });
  const wolna = strzalkaMiedzy("s", "brak", STYL, { x: 800, y: 200 }, { x: 300, y: 200 });
  const przypieta = { ...wolna, przypiecia: { koniec: { element: "cel", x: 1, y: 0.5 } } };
  const przyjmij = (element: ElementTablicy, kolejnosc: number) =>
    elementy.przyjmij([{ operacja: "zmien", element: { ...element, kolejnosc, wersja: 0 } }]);
  /** Końce, do których następna klatka rysuje linię strzałki. */
  const konceWKlatce = () => {
    ctx.lineTo.mockClear();
    vi.mocked(requestAnimationFrame).mock.calls.splice(0).forEach(([klatka]) => klatka(0));
    return [...new Set(ctx.lineTo.mock.calls.map(([x]) => x))];
  };
  przyjmij(cel, 1);
  przyjmij(wolna, 2);
  plotno.wybierz("zaznaczanie", STYL);
  wskaznik("pointerdown", 10, 20);
  wskaznik("pointermove", 30, 20);
  konceWKlatce();

  przyjmij(przypieta, 2);
  expect(konceWKlatce()).toEqual([500]);
  przyjmij(wolna, 2);
  expect(konceWKlatce()).toEqual([300]);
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

it.each<[string, (p: ReturnType<typeof przygotuj>) => void]>([
  ["Escape", ({ plotno }) => plotno.odznacz()],
  ["„Cofnij”", ({ plotno }) => plotno.przerwijZmienianie()],
  ["drugi palec", ({ wskaznik }) => wskaznik("pointerdown", 190, 190, 2, "touch")],
])("%s w trakcie zmiany rozmiaru oddaje ramkę i uchwyty sprzed niej i nic nie wysyła", (_, przerwij) => {
  const przygotowane = przygotuj();
  const { kontener, elementy, plotno, wykonaj, wskaznik } = przygotowane;
  for (const canvas of kontener.querySelectorAll("canvas")) canvas.width = canvas.height = 200;
  // Łamana od (10, 10) do (110, 110) px. Prawy dolny uchwyt stoi 7 px od obrysu.
  const lamana = kreskaZPunktow("lamana", STYL, [{ x: 100, y: 100 }, { x: 1100, y: 1100 }]);
  elementy.przyjmij([{ operacja: "dodaj", element: { ...lamana, kolejnosc: 1, wersja: 0 } }]);
  plotno.wybierz("zaznaczanie", STYL);
  wskaznik("pointerdown", 60, 60, 1, "touch");
  wskaznik("pointerup", 60, 60, 1, "touch");
  const ramkaIUchwyty = () => {
    ctx.roundRect.mockClear();
    vi.mocked(requestAnimationFrame).mock.calls.splice(0).forEach(([klatka]) => klatka(0));
    return [...ctx.roundRect.mock.calls];
  };
  const przedtem = ramkaIUchwyty();

  wskaznik("pointerdown", 118, 118, 1, "touch");
  wskaznik("pointermove", 158, 158, 1, "touch");
  const wTrakcie = ramkaIUchwyty();
  expect(wTrakcie.length).toBeGreaterThan(0);
  expect(wTrakcie[0], "ramka rośnie z elementem").not.toEqual(przedtem[0]);

  przerwij(przygotowane);
  expect(ramkaIUchwyty()).toEqual(przedtem);
  wskaznik("pointerup", 158, 158, 1, "touch");
  expect(wykonaj).not.toHaveBeenCalled();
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

it("o grotach zaznaczonej strzałki słychać też po cudzej zmianie, a wybór tych samych niczego nie wysyła", () => {
  const { plotno, elementy, wykonaj, poGrotach, wskaznik } = przygotuj();
  const zGrotami = (groty: Groty) => ({
    ...strzalkaMiedzy("s", groty, STYL, { x: 500, y: 500 }, { x: 1500, y: 500 }), kolejnosc: 1, wersja: 0,
  });
  elementy.przyjmij([{ operacja: "dodaj", element: zGrotami("koniec") }]);
  plotno.wybierz("zaznaczanie", STYL);

  wskaznik("pointerdown", 100, 50);
  wskaznik("pointerup", 100, 50);
  wskaznik("pointerdown", 100, 50);
  wskaznik("pointermove", 100, 80);
  plotno.zmienGroty("brak");
  expect(wykonaj, "w trakcie ruchu").not.toHaveBeenCalled();
  wskaznik("pointermove", 100, 50);
  wskaznik("pointerup", 100, 50);
  elementy.przyjmij([{ operacja: "zmien", element: zGrotami("poczatek") }]); // obrys się nie zmienia
  expect(poGrotach.mock.calls).toEqual([["koniec"], ["poczatek"]]);

  plotno.zmienGroty("poczatek");
  expect(wykonaj).not.toHaveBeenCalled();
  plotno.zmienGroty("oba");
  expect(wykonaj.mock.calls).toEqual([[[[{ operacja: "zmien", element: zGrotami("oba") }]]]]);
  plotno.odznacz();
  expect(poGrotach).toHaveBeenLastCalledWith(null);
  plotno.usun();
});
