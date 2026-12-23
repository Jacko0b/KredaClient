/** Punkt startu klienta: łączy adresy stron z komponentami i uruchamia Reacta. */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { MojeTablice } from "./Components/MojeTablice.tsx";
import { Tablica } from "./Components/Tablica.tsx";
import { TylkoZalogowani } from "./Components/TylkoZalogowani.tsx";
import "./App.scss";

const router = createBrowserRouter([
  {
    element: <TylkoZalogowani />,
    children: [
      { path: "/", element: <MojeTablice /> },
      { path: "tablica/:id", element: <Tablica /> },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
