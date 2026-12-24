import type { Suit } from "../engine";

const PATHS: Record<Suit, string> = {
  harten: "M12 21C5 15 2 11.5 2 7.6 2 4.8 4.2 3 6.7 3 9 3 11 4.4 12 6.5 13 4.4 15 3 17.3 3 19.8 3 22 4.8 22 7.6 22 11.5 19 15 12 21Z",
  ruiten: "M12 1.5 20 12 12 22.5 4 12Z",
  klaveren: "M12 2A4.7 4.7 0 0 0 8.1 9.3 4.7 4.7 0 1 0 10.9 16.3C10.7 18.7 9.8 20.5 8 22H16C14.2 20.5 13.3 18.7 13.1 16.3A4.7 4.7 0 1 0 15.9 9.3 4.7 4.7 0 0 0 12 2Z",
  schoppen: "M12 1.5C15 6 21.5 9 21.5 14 21.5 17 19.3 18.7 17 18.7 15.4 18.7 14 17.9 13.2 16.7 13.4 19 14.2 20.9 16 22.5H8C9.8 20.9 10.6 19 10.8 16.7 10 17.9 8.6 18.7 7 18.7 4.7 18.7 2.5 17 2.5 14 2.5 9 9 6 12 1.5Z"
};

export function SuitIcon({ suit }: { suit: Suit }) {
  return (
    <svg className="suit" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[suit]} fill="currentColor" />
    </svg>
  );
}
