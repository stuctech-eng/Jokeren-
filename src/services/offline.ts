import { log, logError } from "./diagnostics";

export function enableOffline(version: string): void {
  if (!import.meta.env.PROD) return;
  if (!("serviceWorker" in navigator)) {
    log("info", "Offline gebruik wordt niet ondersteund");
    return;
  }
  navigator.serviceWorker
    .register("/sw.js?v=" + version)
    .then(() => log("info", "Offline gebruik staat aan"))
    .catch((error: unknown) => logError("Offline", error));
}
