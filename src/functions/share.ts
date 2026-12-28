import { find_champion } from "./champions";
import { compare_champions } from "./rules";
import { MODE_LABELS } from "./embeds";
import type { GameState } from "../games/types";

const MAXIMUM_ROWS = 6;
const SQUARES = { correct: "🟩", partial: "🟧", wrong: "🟥" };

export function share_text(state: GameState): string {
  const { champion, number, progress, puzzle } = state;
  const { guesses } = progress;
  const title = `I found #LoLdle champion #${number} in ${MODE_LABELS[puzzle.mode].toLowerCase()} mode in ${guesses.length} ${guesses.length === 1 ? "try" : "tries"}!`;
  if (puzzle.mode !== "classic") return title;

  const rows = [...guesses].reverse().flatMap((name) => {
    const guess = find_champion(name);
    if (!guess) return [];
    const { results, values } = compare_champions(guess, champion);
    const squares = results.map((status) => SQUARES[status]);
    const year = values[values.length - 1];
    if (year.endsWith("↑")) squares[squares.length - 1] = "⬆️";
    if (year.endsWith("↓")) squares[squares.length - 1] = "⬇️";
    return [squares.join("")];
  });
  const hidden = rows.length - MAXIMUM_ROWS;
  return [
    title,
    ...rows.slice(0, MAXIMUM_ROWS),
    ...(hidden > 0 ? [`+${hidden} more`] : []),
  ].join("\n");
}
