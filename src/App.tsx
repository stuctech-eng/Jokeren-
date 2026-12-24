import { useEffect } from "react";
import { BuyOrNotScreen } from "./features/exercises/BuyOrNotScreen";
import { CountPointsScreen } from "./features/exercises/CountPointsScreen";
import { GoOutScreen } from "./features/exercises/GoOutScreen";
import { MayLayScreen } from "./features/exercises/MayLayScreen";
import { WhatToDiscardScreen } from "./features/exercises/WhatToDiscardScreen";
import { WorthBuyingScreen } from "./features/exercises/WorthBuyingScreen";
import { DebugScreen } from "./features/debug/DebugScreen";
import { HomeScreen } from "./features/home/HomeScreen";
import { PlayScreen } from "./features/play/PlayScreen";
import { RulesScreen } from "./features/rules/RulesScreen";
import { useRoute } from "./services/router";

export function App() {
  const route = useRoute();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.screen]);
  switch (route.screen) {
    case "home":
      return <HomeScreen />;
    case "rules":
      return <RulesScreen />;
    case "debug":
      return <DebugScreen />;
    case "mayLay":
      return <MayLayScreen />;
    case "goOut":
      return <GoOutScreen key={route.round ?? "alle"} round={route.round} />;
    case "countPoints":
      return <CountPointsScreen />;
    case "buyOrNot":
      return <BuyOrNotScreen />;
    case "whatToDiscard":
      return <WhatToDiscardScreen />;
    case "worthBuying":
      return <WorthBuyingScreen />;
    case "play":
      return <PlayScreen />;
  }
}
