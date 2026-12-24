export interface LogEntry {
  readonly time: string;
  readonly kind: "fout" | "vraag" | "zet" | "info";
  readonly text: string;
}

const MAX_ENTRIES = 60;
let entries: readonly LogEntry[] = [];
const listeners = new Set<() => void>();

export function log(kind: LogEntry["kind"], text: string): void {
  const time = new Date().toLocaleTimeString("nl-NL");
  entries = [{ time, kind, text }, ...entries].slice(0, MAX_ENTRIES);
  listeners.forEach((listener) => listener());
}

export function logError(source: string, error: unknown): void {
  log("fout", source + ": " + (error instanceof Error ? error.message : String(error)));
}

export function getEntries(): readonly LogEntry[] {
  return entries;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function captureGlobalErrors(): void {
  window.addEventListener("error", (event) => logError("App", event.error ?? event.message));
  window.addEventListener("unhandledrejection", (event) => logError("Proces", event.reason));
}
