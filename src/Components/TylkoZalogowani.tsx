/** Oprawa ekranów, które wymagają sesji. Gdy jej nie ma, pokazuje logowanie, a adres strony zostaje ten sam. */
import { Outlet } from "react-router-dom";
import { useSesja } from "../polaczenie/sesja";
import { Logowanie } from "./Logowanie";

export function TylkoZalogowani() {
  const sesja = useSesja();
  return sesja === "brak" || sesja === "wygasla" ? <Logowanie sesja={sesja} /> : <Outlet />;
}
