/**
 * Uchwyty na końcach zaznaczonej linii lub strzałki: gdzie stoją, który łapie wskaźnik i co robi ciągnięcie, które koniec
 * przesuwa, przypina albo odpina. Działają z każdym rodzajem elementu, który podaje swoje `konce`.
 */
import type { Polozony } from "./elementy";
import { najblizszaCzesc, odleglosc, wyprostowany, type Odcinek, type Punkt } from "./geometria";
import { przyciagniety, type KoniecStrzalki, type Trafione } from "./przypiecia";
import { rodzajElementu } from "./rodzaje";
import type { Konce } from "./rodzaje/rodzaj";
import type { ZmianaRozmiaru } from "./skalowanie";

export type KoniecLinii = keyof Konce;

/** Tyle pikseli ekranu za końcem, na przedłużeniu linii, leży środek uchwytu, więc nie zasłania grotu. */
export const ODSTEP_UCHWYTU = 8;

/** Końce jedynego elementu, przesuniętego o `droga`. Null, gdy jest ich więcej albo ten nie ma końców. */
export function konceJedynego(elementy: Polozony[], { dx, dy }: Odcinek): Konce | null {
  if (elementy.length !== 1) return null;
  const [{ element }] = elementy;
  const rodzaj = rodzajElementu(element);
  return rodzaj.konce?.podaj(rodzaj.przesun(element, dx, dy)) ?? null;
}

/** Środki uchwytów. `piksel` to piksel ekranu w jednostkach, w których podane są końce. */
export function srodkiUchwytow({ poczatek, koniec }: Konce, piksel: number): Konce {
  const [kierunekX, kierunekY] = kierunek(poczatek, koniec);
  const odstep = ODSTEP_UCHWYTU * piksel;
  return {
    poczatek: { x: poczatek.x - kierunekX * odstep, y: poczatek.y - kierunekY * odstep },
    koniec: { x: koniec.x + kierunekX * odstep, y: koniec.y + kierunekY * odstep },
  };
}

/** Koniec, w którego uchwyt trafia punkt. Środkowa jedna trzecia linii zostaje do przesuwania całości. */
export function koniecPod(punkt: Punkt, konce: Konce, piksel: number, promien: number): KoniecLinii | undefined {
  const czesc = najblizszaCzesc(punkt, konce.poczatek, konce.koniec);
  if (czesc >= 1 / 3 && czesc <= 2 / 3) return undefined;
  const srodki = srodkiUchwytow(konce, piksel);
  const [doPoczatku, doKonca] = [odleglosc(punkt, srodki.poczatek), odleglosc(punkt, srodki.koniec)];
  if (Math.min(doPoczatku, doKonca) > promien) return undefined;
  return doPoczatku < doKonca ? "poczatek" : "koniec";
}

/** Podane linie z jednym końcem przesuniętym o drogę wskaźnika. Drugi koniec stoi i zachowuje swoje przypięcie. */
export function przesunKoniec(linie: Polozony[], zmiana: ZmianaRozmiaru<KoniecLinii>, trafione: Trafione): Polozony[] {
  return linie.map((polozony) => {
    const { konce, obrys } = rodzajElementu(polozony.element);
    if (!konce) return polozony;
    const przed = konce.podaj(polozony.element);
    const { punkt, przypiecie } = noweMiejsce(przed, zmiana, trafione);
    const element = konce.zmien(
      polozony.element,
      { ...przed, [zmiana.uchwyt]: punkt },
      { ...konce.przypiecia(polozony.element), [zmiana.uchwyt]: przypiecie },
    );
    return { ...polozony, element, obrys: obrys(element) };
  });
}

function noweMiejsce(
  przed: Konce, { uchwyt, droga, rowno, najmniejszy, zasieg }: ZmianaRozmiaru<KoniecLinii>, trafione: Trafione,
): KoniecStrzalki {
  const ciagniety = przed[uchwyt];
  const stojacy = przed[uchwyt === "poczatek" ? "koniec" : "poczatek"];
  const wskazany = { x: ciagniety.x + droga.dx, y: ciagniety.y + droga.dy };
  if (!rowno) {
    const przypiety = przyciagniety(wskazany, stojacy, { trafione, zasieg, najmniejszy });
    if (przypiety.przypiecie) return przypiety;
  }
  const cel = rowno ? wyprostowany(stojacy, wskazany) : wskazany;
  // Linia krótsza od najmniejszej może tylko urosnąć.
  const najblizej = Math.min(najmniejszy, odleglosc(stojacy, ciagniety));
  if (odleglosc(stojacy, cel) >= najblizej) return { punkt: cel };
  const [kierunekX, kierunekY] = kierunek(stojacy, cel);
  return { punkt: { x: Math.round(stojacy.x + kierunekX * najblizej), y: Math.round(stojacy.y + kierunekY * najblizej) } };
}

/** Odcinek długości 1 w stronę `cel`, a gdy to to samo miejsce, w prawo. */
function kierunek(od: Punkt, cel: Punkt): [x: number, y: number] {
  const dlugosc = odleglosc(od, cel);
  return dlugosc === 0 ? [1, 0] : [(cel.x - od.x) / dlugosc, (cel.y - od.y) / dlugosc];
}
