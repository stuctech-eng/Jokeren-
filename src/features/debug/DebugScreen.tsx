import { useSyncExternalStore } from "react";
import { getEntries, subscribe } from "../../services/diagnostics";
import { Screen } from "../../ui/Screen";

export function DebugScreen() {
  const entries = useSyncExternalStore(subscribe, getEntries);
  const facts = [
    ["Versie", __APP_VERSION__],
    ["Internet", navigator.onLine ? "verbonden" : "geen verbinding"],
    ["Op beginscherm", window.matchMedia("(display-mode: standalone)").matches ? "ja" : "nee"],
    ["Offline klaar", navigator.serviceWorker?.controller ? "ja" : "nee"],
    ["Schermmaat", window.innerWidth + " x " + window.innerHeight],
    ["Toestel", navigator.userAgent]
  ];
  return (
    <Screen title="Controle">
      <p>Klopt er iets niet in de app? Maak dan een schermafdruk van deze pagina.</p>
      <dl className="facts">
        {facts.map(([name, value]) => (
          <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <h2>Laatste meldingen</h2>
      {entries.length === 0 ? <p>Nog geen meldingen.</p> : (
        <ul className="log">
          {entries.map((entry, i) => (
            <li key={i} className={entry.kind === "fout" ? "is-error" : undefined}>
              {entry.time} {entry.kind}: {entry.text}
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
