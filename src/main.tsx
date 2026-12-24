import { createRoot } from "react-dom/client";
import { App } from "./App";
import { captureGlobalErrors } from "./services/diagnostics";
import { enableOffline } from "./services/offline";
import { ErrorBoundary } from "./ui/ErrorBoundary";
import "./styles.css";

captureGlobalErrors();
enableOffline(__APP_VERSION__);

const root = document.getElementById("root");
if (root === null) throw new Error("Het startpunt van de app ontbreekt.");
createRoot(root).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
