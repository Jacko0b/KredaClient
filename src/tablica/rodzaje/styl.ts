/** Styl linii, wspólny dla rodzajów elementów, które się z niej składają. Zakresy pól podaje PROTOKOL.md serwera. */

export interface Styl {
  /** W zapisie #rrggbb. */
  kolor: string;
  /** W dziesiątych częściach jednostki. */
  grubosc: number;
  /** W procentach. */
  krycie: number;
}
