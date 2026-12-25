/** Ogranicza, jak często coś się dzieje. Dzięki temu klient mieści się w limicie wiadomości, który ma serwer. */

/**
 * Zwraca prośbę o wykonanie czynności. Wykona się od razu, a gdy od poprzedniego razu minęło mniej niż `odstep`
 * milisekund, dopiero po nim. Kilka próśb w tym czasie daje jedno wykonanie.
 */
export function najwyzejCo(odstep: number, czynnosc: () => void): () => void {
  let ostatnio = -Infinity;
  let czeka = false;

  function wykonaj() {
    czeka = false;
    ostatnio = performance.now();
    czynnosc();
  }

  return () => {
    if (czeka) return;
    const zostalo = ostatnio + odstep - performance.now();
    if (zostalo <= 0) {
      wykonaj();
    } else {
      czeka = true;
      setTimeout(wykonaj, zostalo);
    }
  };
}
