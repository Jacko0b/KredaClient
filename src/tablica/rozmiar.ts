/** Pilnuje rozmiaru kontenera i gęstości ekranu, która zmienia się np. po przeniesieniu okna na inny monitor. */

/** Woła `poZmianie` na początku i po każdej zmianie. Zwraca funkcję, która kończy pilnowanie. */
export function pilnujRozmiaru(kontener: HTMLElement, poZmianie: () => void): () => void {
  const rozmiar = new ResizeObserver(poZmianie); // pierwsze wywołanie następuje zaraz po observe()
  rozmiar.observe(kontener);

  let gestosc: MediaQueryList;
  function pilnujGestosci() {
    // Zapytanie dotyczy jednej gęstości, więc po każdej zmianie potrzebne jest nowe.
    gestosc = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    gestosc.addEventListener("change", poZmianieGestosci, { once: true });
  }
  function poZmianieGestosci() {
    poZmianie();
    pilnujGestosci();
  }
  pilnujGestosci();

  return () => {
    rozmiar.disconnect();
    gestosc.removeEventListener("change", poZmianieGestosci);
  };
}
