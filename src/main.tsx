/** Punkt startu klienta: łączy adresy stron z komponentami i uruchamia Reacta. */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { MojeTablice } from "./Components/MojeTablice.tsx";
import { NieZnaleziono } from "./Components/NieZnaleziono.tsx";
import { Tablica } from "./Components/Tablica.tsx";
import { TylkoZalogowani } from "./Components/TylkoZalogowani.tsx";
import { Zaproszenie } from "./Components/Zaproszenie.tsx";
import "./App.scss";

const router = createBrowserRouter([
  {
    element: <TylkoZalogowani />,
    children: [
      { path: "/", element: <MojeTablice /> },
      { path: "tablica/:id", element: <Tablica /> },
    ],
  },
  { path: "zaproszenie", element: <Zaproszenie /> },
  {
    path: "*",
    element: (
      <NieZnaleziono naglowek="Nie ma takiej strony">Sprawdź, czy link został skopiowany w całości.</NieZnaleziono>
    ),
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
