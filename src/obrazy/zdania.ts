/** Zdania dla użytkownika o obrazach, których nie udało się dodać. */
import { Odmowa } from "../polaczenie/zapytanie";
import { ZlyPlik } from "./przygotowanie";

const ZA_DUZY = "Obraz jest za duży. Może mieć najwyżej 10 MB.";
const ZLY_TYP = "Tego pliku nie da się dodać. Wybierz PNG, JPEG, WebP albo GIF.";
const NIE_DOTARL = "Obraz nie dotarł na serwer. Sprawdź połączenie i dodaj go jeszcze raz.";

const WADY: Record<ZlyPlik["wada"], string> = {
  zaDuzy: ZA_DUZY,
  zlyTyp: ZLY_TYP,
  uszkodzony: "Nie udało się odczytać obrazu. Plik może być uszkodzony.",
  zaDuzoPikseli: "Obraz ma za dużo pikseli. Zmniejsz go i dodaj jeszcze raz.",
};

const ODMOWY: Record<number, string> = {
  400: NIE_DOTARL,
  413: ZA_DUZY,
  415: ZLY_TYP,
  429: "Wysyłasz za dużo obrazów naraz. Poczekaj chwilę i dodaj go jeszcze raz.",
  507: "Na serwerze brakuje miejsca na obrazy.",
};

/** Dlaczego nie udało się dodać obrazu. Wszystko poza wadą pliku i odmową serwera to kłopot z połączeniem. */
export async function zdanieOBledzie(blad: unknown): Promise<string> {
  if (blad instanceof ZlyPlik) return WADY[blad.wada];
  if (!(blad instanceof Odmowa)) return NIE_DOTARL;
  // Ten kod ma kilka powodów i tylko serwer wie, o który chodzi. Podaje go po polsku.
  if (blad.odpowiedz.status === 422) return (await blad.odpowiedz.text()).trim();
  return ODMOWY[blad.odpowiedz.status] ?? "Nie udało się dodać obrazu. Spróbuj ponownie.";
}

export function zdanieONieudanych(ile: number, ostatnie: string): string {
  return ile > 1 ? `Nie dodano obrazów: ${ile}. ${ostatnie}` : ostatnie;
}
