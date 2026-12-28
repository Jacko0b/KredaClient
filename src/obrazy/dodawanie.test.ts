/** Testy kolejki obrazów: kolejność, postęp, zdania o błędach, anulowanie i to, kiedy obraz trafia na tablicę. */
import { expect, it, vi } from "vitest";
import { Odmowa } from "../polaczenie/zapytanie";
import type { PlikObrazu } from "../tablica/miejsceObrazu";
import { NIC_SIE_NIE_DZIEJE, utworzDodawanie, type StanDodawania } from "./dodawanie";
import { ZlyPlik } from "./przygotowanie";

const odmowa = (status: number, tresc = "") => new Odmowa(new Response(tresc, { status }));
const plik = (nazwa: string) => new File([], nazwa);

/** Każde wysłanie czeka, aż test je zakończy. */
function przygotuj() {
  let stan: StanDodawania = NIC_SIE_NIE_DZIEJE;
  const wysylane: { skrot: string; przyjmij: (inny?: PlikObrazu) => void; odrzuc: (blad: unknown) => void; postep: (procent: number) => void }[] = [];
  const wstaw = vi.fn();
  const dodawanie = utworzDodawanie({
    przygotuj: async (wybrany) => {
      const skrot = (wybrany as File).name;
      if (skrot === "zly") throw new ZlyPlik("zlyTyp");
      return { skrot } as PlikObrazu;
    },
    wyslij: (obraz, postep) =>
      new Promise((gotowy, odrzuc) => {
        wysylane.push({ skrot: obraz.skrot, przyjmij: (inny = obraz) => gotowy(inny), odrzuc, postep });
      }),
    wstaw,
    poStanie: (nowy) => (stan = nowy),
  });
  const ostatnie = async (skrot: string) => {
    await vi.waitFor(() => expect(wysylane.at(-1)?.skrot).toBe(skrot));
    return wysylane.at(-1)!;
  };
  const wstawione = () => wstaw.mock.calls.map(([{ skrot }, ktory]) => [skrot, ktory]);
  const koniec = () => vi.waitFor(() => expect(stan.postep).toBeNull());
  return { ...dodawanie, stan: () => stan, ostatnie, wysylane, wstawione, koniec };
}

it("wysyła po kolei, liczy też pliki dodane w trakcie i wstawia dopiero przyjęte", async () => {
  const { dodaj, stan, ostatnie, wstawione, koniec } = przygotuj();
  dodaj([plik("a"), plik("b")]);
  expect(stan().postep).toEqual({ etap: "przygotowanie", procent: 0, numer: 1, ile: 2 });

  const a = await ostatnie("a");
  a.postep(45);
  expect(stan().postep).toEqual({ etap: "wysylanie", procent: 45, numer: 1, ile: 2 });
  dodaj([plik("c")]);
  expect(stan().postep).toMatchObject({ numer: 1, ile: 3 });
  a.postep(100);
  expect(stan().postep).toMatchObject({ etap: "zapisywanie", numer: 1, ile: 3 });
  expect(wstawione()).toEqual([]);
  a.przyjmij();

  (await ostatnie("b")).przyjmij();
  expect(wstawione()).toEqual([["a", 0]]);
  (await ostatnie("c")).przyjmij();
  await koniec();
  expect(wstawione()).toEqual([["a", 0], ["b", 1], ["c", 2]]);
  expect(stan()).toEqual({ postep: null, blad: null, dodano: true });
});

it("wstawia ten obraz, który podał serwer, a nie ten przygotowany", async () => {
  const { dodaj, ostatnie, wstawione, koniec } = przygotuj();
  dodaj([plik("a")]);
  (await ostatnie("a")).przyjmij({ skrot: "wcześniejszy" } as PlikObrazu);
  await koniec();
  expect(wstawione()).toEqual([["wcześniejszy", 0]]);
});

it("zły plik i odmowa serwera nie zatrzymują następnych, a zdanie dotyczy ostatniego", async () => {
  const { dodaj, stan, ostatnie, wstawione, koniec } = przygotuj();
  dodaj([plik("zly"), plik("a"), plik("b")]);
  (await ostatnie("a")).odrzuc(odmowa(507));
  (await ostatnie("b")).przyjmij();
  await koniec();

  expect(wstawione()).toEqual([["b", 0]]);
  expect(stan().blad).toBe("Nie dodano obrazów: 2. Na serwerze brakuje miejsca na obrazy.");
});

it("brak połączenia kończy kolejkę, a następne dodawanie zaczyna od nowa i chowa błąd", async () => {
  const { dodaj, stan, ostatnie, wysylane, koniec } = przygotuj();
  dodaj([plik("a"), plik("b"), plik("c")]);
  (await ostatnie("a")).odrzuc(new TypeError("Failed to fetch"));
  await koniec();
  expect(stan().blad).toMatch(/^Nie dodano obrazów: 3\. Obraz nie dotarł na serwer/);
  expect(wysylane).toHaveLength(1);

  dodaj([plik("d")]);
  expect(stan()).toMatchObject({ blad: null, postep: { numer: 1, ile: 1 } });
  await ostatnie("d");
});

it("powód odmowy 422 podaje serwer, a utrata dostępu kończy kolejkę bez zdania", async () => {
  const { dodaj, stan, ostatnie, wysylane, koniec } = przygotuj();
  dodaj([plik("a")]);
  (await ostatnie("a")).odrzuc(odmowa(422, "Powód z serwera\n"));
  await koniec();
  expect(stan().blad).toBe("Powód z serwera");

  dodaj([plik("b"), plik("c")]);
  (await ostatnie("b")).odrzuc(odmowa(404));
  await koniec();
  expect(stan().blad).toBeNull();
  expect(wysylane).toHaveLength(2);
});

it("anulowanie porzuca całą kolejkę: spóźniona odpowiedź nic nie wstawia ani nie psuje następnej kolejki", async () => {
  const { dodaj, anuluj, stan, ostatnie, wysylane, wstawione, koniec } = przygotuj();
  dodaj([plik("a"), plik("b")]);
  const a = await ostatnie("a");
  anuluj();
  expect(stan()).toEqual(NIC_SIE_NIE_DZIEJE);

  dodaj([plik("c")]);
  const c = await ostatnie("c");
  a.postep(80);
  a.przyjmij();
  expect(stan().postep).toMatchObject({ procent: 0 });
  c.przyjmij();
  await koniec();
  expect(wysylane.map(({ skrot }) => skrot)).toEqual(["a", "c"]);
  expect(wstawione()).toEqual([["c", 0]]);
});
