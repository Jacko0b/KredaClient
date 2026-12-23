/** Żądania o tablice do serwera. Strona i API mają jeden adres, więc wystarcza sama ścieżka. */

/** Tworzy pustą tablicę i zwraca jej identyfikator. */
export async function utworzTablice(): Promise<string> {
  const odpowiedz = await fetch("/api/tablice", { method: "POST" });
  if (!odpowiedz.ok) throw new Error("Nie udało się utworzyć tablicy");
  return odpowiedz.json();
}
