/** Testy zmian w rozmowie z serwerem: potwierdzanie i odrzucanie list, ponowne wysyłanie po zerwaniu i limity wysyłania. */
import { expect, it } from "vitest";
import { kreskaZPunktow } from "../tablica/rodzaje/kreska";
import { ksztaltMiedzy } from "../tablica/rodzaje/ksztalt";
import { gniazdo, kreska, minelo, przygotujRozmowe, rozmowa, STYL, wykonaj, zacznij } from "./rozmowa.atrapa";

przygotujRozmowe();

it("po zerwaniu wysyła listy bez potwierdzenia z tymi samymi identyfikatorami i prosi o różnice", async () => {
  const { stan, dodaj, widoczne } = zacznij();
  gniazdo().wpusc();
  gniazdo().dajKawalki(1);
  dodaj("potwierdzona");
  dodaj("niepotwierdzona");
  await minelo(100);
  const [pierwsza, druga] = gniazdo().listy();
  gniazdo().odbierz({ typ: "potwierdzenie", id: pierwsza.id, wersja: 2, kolejnosc: { potwierdzona: 1 } });

  gniazdo().onclose!({ code: 1001 });
  expect(stan()).toMatchObject({ etap: "ponawianie", osoby: [] });
  dodaj("bez polaczenia");
  expect(widoczne()).toEqual(["potwierdzona", "niepotwierdzona", "bez polaczenia"]);

  await minelo(500);
  gniazdo().wpusc();
  await minelo(100);
  expect(gniazdo().wyslane[0]).toMatchObject({ typ: "kawalki", kawalki: expect.arrayContaining([{ x: 0, y: 0, wersja: 2 }]) });
  expect(gniazdo().listy()).toMatchObject([{ id: druga.id }, { zmiany: [{ element: { id: "bez polaczenia" } }] }]);
});

it("lista zapisana przed zerwaniem nie znika z ekranu, a po wczytaniu kawałków rozstrzyga serwer", async () => {
  const { dodaj, widoczne } = zacznij();
  gniazdo().wpusc();
  gniazdo().dajKawalki(1);
  dodaj("zostala");
  dodaj("wymazana w miedzyczasie");
  await minelo(100);
  gniazdo().onclose!({ code: 1006 });
  await minelo(500);
  gniazdo().wpusc();
  await minelo(100);

  for (const { id } of gniazdo().listy()) gniazdo().odbierz({ typ: "potwierdzenie", id, wersja: 3 });
  expect(widoczne()).toEqual(["zostala", "wymazana w miedzyczasie"]);
  gniazdo().dajKawalki(4, [{ ...kreska("zostala"), kolejnosc: 1, wersja: 2 }]);

  expect(widoczne()).toEqual(["zostala"]);
});

it("po potwierdzeniu samego usuwania, które ma pustą kolejność, element nie wraca", async () => {
  const { usun, widoczne } = zacznij();
  gniazdo().wpusc();
  gniazdo().dajKawalki(1, [{ ...kreska("a"), kolejnosc: 1, wersja: 1 }]);

  usun("a");
  await minelo(20);
  gniazdo().odbierz({ typ: "potwierdzenie", id: gniazdo().listy()[0].id, wersja: 2, kolejnosc: {} });

  expect(widoczne()).toEqual([]);
});

it("odrzucona zmiana znika i jest o niej komunikat do następnego potwierdzenia, także przy samym usuwaniu", async () => {
  const { stan, dodaj, usun, widoczne, poOdrzuceniu } = zacznij();
  gniazdo().wpusc();
  const odrzucOstatnia = () => gniazdo().odbierz({ typ: "blad", id: gniazdo().listy().at(-1)!.id, powod: "nie" });

  dodaj("a");
  await minelo(20);
  odrzucOstatnia();
  expect(widoczne()).toEqual([]);
  expect(poOdrzuceniu.mock.calls).toEqual([[gniazdo().listy()[0].id]]);
  expect(stan()).toMatchObject({ odrzucono: "blad" });

  dodaj("b");
  await minelo(20);
  gniazdo().odbierz({ typ: "potwierdzenie", id: gniazdo().listy().at(-1)!.id, wersja: 1, kolejnosc: { b: 1 } });
  expect(stan()).toMatchObject({ odrzucono: null });

  usun("b");
  await minelo(20);
  odrzucOstatnia();
  expect(widoczne()).toEqual(["b"]);
  expect(stan()).toMatchObject({ odrzucono: "blad" });
});

it("listy większej niż wiadomość nie wysyła, bo serwer zerwałby połączenie", async () => {
  const { stan, widoczne, dodaj, poOdrzuceniu } = zacznij();
  gniazdo().wpusc();
  const punkty = Array.from({ length: 10_000 }, (_, i) => ({ x: i * 100, y: 0 }));

  rozmowa.wykonaj({ id: "za duza", zmiany: [{ operacja: "dodaj", element: kreskaZPunktow("a", STYL, punkty) }] });
  dodaj("b");
  await minelo(100);

  expect(gniazdo().listy()).toMatchObject([{ zmiany: [{ element: { id: "b" } }] }]);
  expect(widoczne()).toEqual(["b"]);
  expect(stan()).toMatchObject({ odrzucono: "zaDuza" });
  expect(poOdrzuceniu.mock.calls).toEqual([["za duza"]]);
});

it("za dużą listę odrzuca od razu także bez połączenia, a gdy odrzuci ją serwer, powód jest ten sam", async () => {
  const { stan, widoczne, dodaj } = zacznij();
  const punkty = Array.from({ length: 10_000 }, (_, i) => ({ x: i * 100, y: 0 }));
  wykonaj({ operacja: "dodaj", element: kreskaZPunktow("a", STYL, punkty) });
  expect(widoczne()).toEqual([]);
  expect(stan()).toMatchObject({ odrzucono: "zaDuza" });

  gniazdo().wpusc();
  dodaj("b");
  await minelo(100);
  gniazdo().odbierz({ typ: "potwierdzenie", id: gniazdo().listy()[0].id, wersja: 1, kolejnosc: { b: 1 } });
  expect(stan()).toMatchObject({ odrzucono: null });
  wykonaj({ operacja: "przesun", id: "b", x: 500, y: 0 });
  await minelo(100);
  gniazdo().odbierz({ typ: "blad", id: gniazdo().listy()[1].id, powod: "za dużo", zaDuza: true });
  expect(stan()).toMatchObject({ odrzucono: "zaDuza" });
});

it("przesunięcie, którego cofnięcie nie zmieściłoby się w wiadomości, odrzuca od razu, a trochę mniejsze wysyła", async () => {
  const { stan } = zacznij();
  gniazdo().wpusc();
  const daleko = { x: -100_000_000, y: -100_000_000 };
  const kreski = Array.from({ length: 800 }, () => kreskaZPunktow(crypto.randomUUID(), STYL, [daleko]));
  gniazdo().dajKawalki(1, kreski.map((element, i) => ({ ...element, kolejnosc: i + 1 })));
  const przesun = (ile: number) =>
    rozmowa.wykonaj({
      id: crypto.randomUUID(),
      zmiany: kreski.slice(0, ile).map(({ id }) => ({ operacja: "przesun", id, x: 0, y: 0 })),
    });

  przesun(700); // samo zajmuje około 57 KB, a cofnięcie około 70 KB
  await minelo(100);
  expect(stan()).toMatchObject({ odrzucono: "zaDuza" });
  expect(gniazdo().listy()).toEqual([]);

  przesun(600);
  await minelo(100);
  expect(gniazdo().listy()).toHaveLength(1);
});

it("wiele zmian naraz mieści się w limicie wiadomości na sekundę", async () => {
  const { dodaj } = zacznij();
  gniazdo().wpusc();
  for (let i = 0; i < 200; i++) dodaj(`${i}`);

  await minelo(1000);
  expect(gniazdo().listy().length).toBeLessThanOrEqual(51);
  await minelo(4000);
  expect(gniazdo().listy()).toHaveLength(200);
});

it("na żywo wysyła i porzuca kreskę, a kształtu inni nie dostają przed puszczeniem", async () => {
  zacznij();
  gniazdo().wpusc();
  const ksztalt = ksztaltMiedzy("ksztalt", "kolo", STYL, { x: 0, y: 0 }, { x: 100, y: 100 });
  for (const element of [ksztalt, kreska("kreska")]) {
    rozmowa.pokazRuch([element]);
    await minelo(100);
    rozmowa.porzucRuch([element]);
    rozmowa.pokazRuch([]);
  }

  const ruch = gniazdo().wyslane.filter(({ typ }) => typ === "punkty" || typ === "porzuc");
  expect(ruch).toMatchObject([{ typ: "punkty", id: "kreska" }, { typ: "porzuc", id: "kreska" }]);
});

it("element usunięty i przywrócony tuż przed zerwaniem zostaje, gdy serwer potwierdza obie listy jako powtórki", async () => {
  const { usun, widoczne } = zacznij();
  const a = { ...kreska("a"), kolejnosc: 1 };
  gniazdo().wpusc();
  gniazdo().dajKawalki(1, [a]);
  usun("a");
  wykonaj({ operacja: "dodaj", id: "a" });
  await minelo(100);
  gniazdo().onclose!({ code: 1006 });
  await minelo(500);
  gniazdo().wpusc();
  await minelo(100);

  gniazdo().dajKawalki(3, [a]);
  for (const { id } of gniazdo().listy()) gniazdo().odbierz({ typ: "potwierdzenie", id, wersja: 3 });

  expect(widoczne()).toEqual(["a"]);
});

it("limit wiadomości liczy w bajtach, bo emoji w tekście zajmuje ich kilka", async () => {
  const { stan } = zacznij();
  gniazdo().wpusc();
  const fragmenty = (znak: string) => [{ tekst: znak.repeat(20_000), rozmiar: 240, kolor: "#000000" }];
  const tekst = { rodzaj: "tekst", x: 0, y: 0, szerokosc: 100, wysokosc: 324 } as const;
  wykonaj({ operacja: "dodaj", element: { ...tekst, id: "litery", fragmenty: fragmenty("ab") } });
  expect(stan()).toMatchObject({ odrzucono: null });
  wykonaj({ operacja: "dodaj", element: { ...tekst, id: "emoji", fragmenty: fragmenty("😀") } });
  expect(stan()).toMatchObject({ odrzucono: "zaDuza" });
  await minelo(100);
  expect(gniazdo().listy()).toMatchObject([{ zmiany: [{ element: { id: "litery" } }] }]);
});
