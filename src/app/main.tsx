// Rôle : point d'entrée du navigateur : thème, rendu React, puis retrait de l'écran de démarrage.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { startTheme } from "@/ui/theme";
import { App } from "./app";
import "@fontsource-variable/inter";
import "./styles.css";

startTheme();

const root = document.getElementById("root");
if (!root) throw new Error("élément #root absent de index.html");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// L'écran de démarrage de index.html s'efface en fondu une fois React peint (sans saut).
const splash = document.getElementById("splash");
if (splash) {
  requestAnimationFrame(() => {
    splash.dataset.done = "";
    setTimeout(() => splash.remove(), 400);
  });
}
