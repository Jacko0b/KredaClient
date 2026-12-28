// @vitest-environment node
/** Testy przygotowania obrazu: kiedy plik jest zapisywany od nowa, w jakich wymiarach, i który limit go dotyczy. */
import { createHash } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import { przygotujObraz } from "./przygotowanie";

const PNG = "\x89PNG\r\n\x1a\n";
const GIF = "GIF89a";
const plik = (poczatek: string, bajty = 100) =>
  new Blob([Uint8Array.from(poczatek, (znak) => znak.charCodeAt(0)), new Uint8Array(bajty)]);

/** Przeglądarka, która z każdego pliku czyta obraz o tych wymiarach, a wątek zmniejsza go do pliku z jednym bajtem. */
function przegladarka(width: number, height: number) {
  const zapisane: [number, number][] = [];
  vi.stubGlobal("createImageBitmap", async () => ({ width, height, close: () => {} }));
  vi.stubGlobal(
    "Worker",
    class {
      onmessage!: (zdarzenie: { data: Blob }) => void;
      postMessage({ szerokosc, wysokosc }: { szerokosc: number; wysokosc: number }) {
        zapisane.push([szerokosc, wysokosc]);
        this.onmessage({ data: new Blob(["x"]) });
      }
      terminate() {}
    },
  );
  return zapisane;
}

afterEach(() => void vi.unstubAllGlobals());

it.each([
  [6000, 4000, 2560, 1707],
  [3000, 4000, 1920, 2560],
  [2561, 1, 2560, 1],
  [100_000, 2, 2560, 1],
])("obraz %i×%i zapisuje od nowa jako %i×%i", async (width, height, szerokosc, wysokosc) => {
  const zapisane = przegladarka(width, height);
  await expect(przygotujObraz(plik(PNG))).resolves.toMatchObject({ szerokosc, wysokosc });
  expect(zapisane).toEqual([[szerokosc, wysokosc]]);
});

it.each([
  ["PNG o boku równym limitowi", PNG, 2560, 100],
  ["duży GIF", GIF, 3000, 20],
])("nie zapisuje od nowa: %s", async (_, poczatek, width, height) => {
  const zapisane = przegladarka(width, height);
  await expect(przygotujObraz(plik(poczatek))).resolves.toMatchObject({ szerokosc: width, wysokosc: height });
  expect(zapisane).toEqual([]);
});

it("skrót oryginału podaje tylko przy pliku zapisanym od nowa", async () => {
  const wybrany = plik(PNG);
  const skrot = createHash("sha256").update(new Uint8Array(await wybrany.arrayBuffer())).digest("hex");
  przegladarka(6000, 4000);
  expect((await przygotujObraz(wybrany)).oryginal).toBe(skrot);
  przegladarka(100, 100);
  expect((await przygotujObraz(wybrany)).oryginal).toBeUndefined();
});

it("limit 10 MB dotyczy pliku po zmniejszeniu", async () => {
  const WIELKI = 11 * 1024 * 1024;
  przegladarka(6000, 4000);
  await expect(przygotujObraz(plik(PNG, WIELKI))).resolves.toMatchObject({ szerokosc: 2560 });
  await expect(przygotujObraz(plik(GIF, WIELKI))).rejects.toMatchObject({ wada: "zaDuzy" });
});

it("pliku, którego przeglądarka nie umie odczytać, nie przyjmuje", async () => {
  vi.stubGlobal("createImageBitmap", () => Promise.reject(new Error("nie da się")));
  await expect(przygotujObraz(plik(PNG))).rejects.toMatchObject({ wada: "uszkodzony" });
});
