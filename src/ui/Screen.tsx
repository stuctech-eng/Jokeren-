import type { ReactNode } from "react";
import { PATHS } from "../services/router";

interface ScreenProps {
  readonly title: string;
  readonly aside?: ReactNode;
  readonly footer?: ReactNode;
  readonly children: ReactNode;
}

export function Screen({ title, aside, footer, children }: ScreenProps) {
  return (
    <div className="screen">
      <header className="bar">
        <a className="back" href={PATHS.home}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Start
        </a>
        {aside}
      </header>
      <main className="content">
        <h1>{title}</h1>
        {children}
      </main>
      {footer ? <footer className="actions">{footer}</footer> : null}
    </div>
  );
}
