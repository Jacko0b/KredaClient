/** Oprawa ekranów, które wymagają sesji. Gdy jej nie ma, pokazuje logowanie, a adres strony zostaje ten sam. */
import { Outlet } from "react-router-dom";
import { useSesja } from "../polaczenie/sesja";
import { Logowanie } from "./Logowanie";
import { OknoUtraty } from "./OknoUtraty";

export function TylkoZalogowani() {
  const sesja = useSesja();
  if (sesja === "brak" || sesja === "wygasla" || sesja === "wylogowana") return <Logowanie sesja={sesja} />;
  return (
    <>
      <Outlet />
      <OknoUtraty />
    </>
  );
}
