/** Wartość wspólna dla całej karty, poza Reactem. Komponenty czytają ją przez `useSyncExternalStore`. */
export function wspolnaWartosc<T>(poczatkowa: T) {
  let wartosc = poczatkowa;
  const sluchacze = new Set<() => void>();
  return {
    odczytaj: () => wartosc,
    zmien(nowa: T) {
      wartosc = nowa;
      sluchacze.forEach((powiadom) => powiadom());
    },
    /** Zwraca funkcję, która kończy słuchanie. */
    sluchaj(powiadom: () => void) {
      sluchacze.add(powiadom);
      return () => void sluchacze.delete(powiadom);
    },
  };
}
