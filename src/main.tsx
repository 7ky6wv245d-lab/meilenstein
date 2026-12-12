import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/instrument-sans";
import "@fontsource/anton";
import "./styles.css";
import App from "./App";
import { createBackend } from "./backend";
import { AppProvider } from "./ctx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AppProvider backend={createBackend()}>
        <App />
      </AppProvider>
    </BrowserRouter>
  </StrictMode>,
);
