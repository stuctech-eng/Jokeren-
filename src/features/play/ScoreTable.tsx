import { totalScore } from "../../engine";
import type { GameState } from "../../engine";
import { formatMoney } from "../../modules/table/describe";

export function ScoreTable({ state }: { state: GameState }) {
  const played = state.players[0].roundScores.length;
  return (
    <>
      <table className="scores">
        <thead>
          <tr>
            <th scope="col">Spel</th>
            {state.players.map((player) => <th key={player.name} scope="col">{player.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: played }, (_, round) => (
            <tr key={round}>
              <th scope="row">{round + 1}</th>
              {state.players.map((player) => <td key={player.name}>{player.roundScores[round]}</td>)}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Punten</th>
            {state.players.map((player) => <td key={player.name}>{totalScore(player)}</td>)}
          </tr>
          <tr>
            <th scope="row">Centen</th>
            {state.players.map((player) => <td key={player.name}>{player.money}</td>)}
          </tr>
        </tfoot>
      </table>
      {state.phase === "gameEnd" ? null : <p>In de pot: {formatMoney(state.pot)}. De minste punten na spel 7 wint de pot.</p>}
    </>
  );
}
