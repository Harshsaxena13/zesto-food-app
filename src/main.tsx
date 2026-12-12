import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

// Self-hosted fonts (Latin only): no render-blocking request to another server, and they work offline.
import "@fontsource/syne/latin-600.css";
import "@fontsource/syne/latin-700.css";
import "@fontsource/syne/latin-800.css";
import "@fontsource/dm-sans/latin-300.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-400-italic.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "./styles/tokens.css";
import "./styles/reset.css";
import "./styles/animations.css";
import App from "./App";
import "./pwa/install"; // catches the browser's install event, which can fire before React renders

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
