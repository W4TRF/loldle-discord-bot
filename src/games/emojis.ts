import { Embed_game, add_cited_champions } from "../functions/embeds";
import { is_over, wrong_guesses, type GameState, type GameView } from "./types";

export function visible_emojis(state: GameState): string[] {
  const visible_count = wrong_guesses(state) + 1;
  return state.champion.emojis.map((emoji, index) =>
    is_over(state) || index < visible_count ? emoji.trim() : ":grey_question:",
  );
}

export async function render(state: GameState): Promise<GameView> {
  const embed = Embed_game(
    "emoji",
    state.number,
    `Which champion do these emojis describe?\n\n# ${visible_emojis(state).join("  ")}`,
  );
  add_cited_champions(embed, state.progress.guesses);
  return { embeds: [embed], files: [] };
}
