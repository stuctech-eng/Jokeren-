import { useSyncExternalStore } from "react";

export type Route =
  | { readonly screen: "home" }
  | { readonly screen: "rules" }
  | { readonly screen: "debug" }
  | { readonly screen: "mayLay" }
  | { readonly screen: "goOut"; readonly round?: number }
  | { readonly screen: "countPoints" }
  | { readonly screen: "buyOrNot" };

const ROUND_COUNT = 7;

export const PATHS = {
  home: "#/",
  rules: "#/spelregels",
  debug: "#/controle",
  mayLay: "#/mag-dit",
  goOut: "#/uitkomen",
  countPoints: "#/punten",
  buyOrNot: "#/kopen"
} as const;

export function parseRoute(hash: string): Route {
  const [path, value] = hash.replace(/^#\/?/, "").split("/");
  switch (path) {
    case "spelregels":
      return { screen: "rules" };
    case "controle":
      return { screen: "debug" };
    case "mag-dit":
      return { screen: "mayLay" };
    case "uitkomen": {
      const round = Number(value);
      const valid = Number.isInteger(round) && round >= 1 && round <= ROUND_COUNT;
      return valid ? { screen: "goOut", round } : { screen: "goOut" };
    }
    case "punten":
      return { screen: "countPoints" };
    case "kopen":
      return { screen: "buyOrNot" };
    default:
      return { screen: "home" };
  }
}

function subscribe(listener: () => void): () => void {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash));
}
