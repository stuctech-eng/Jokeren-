import { Component } from "react";
import type { ReactNode } from "react";
import { logError } from "../services/diagnostics";

interface ErrorBoundaryState {
  readonly message: string | null;
}

export class ErrorBoundary extends Component<{ readonly children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { message: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { message: error instanceof Error ? error.message : String(error) };
  }

  componentDidCatch(error: unknown): void {
    logError("Scherm", error);
  }

  render(): ReactNode {
    if (this.state.message === null) return this.props.children;
    return (
      <div className="screen">
        <main className="content">
          <h1>Er ging iets mis</h1>
          <p>Maak een schermafdruk van deze melding en start de app opnieuw.</p>
          <p className="notice is-wrong">{this.state.message}</p>
          <button type="button" className="button" onClick={() => window.location.assign("/")}>
            Opnieuw starten
          </button>
        </main>
      </div>
    );
  }
}
