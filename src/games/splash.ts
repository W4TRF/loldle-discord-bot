import { AttachmentBuilder } from "discord.js";
import { Embed_game, add_cited_champions } from "../functions/embeds";
import { build_splash } from "../functions/images";
import { is_over, wrong_guesses, type GameState, type GameView } from "./types";

export async function render(state: GameState): Promise<GameView> {
  const image = await build_splash(
    state.puzzle.details.splash!,
    is_over(state) ? "full" : wrong_guesses(state),
  );

  const embed = Embed_game(
    "splash",
    state.number,
    "Which champion has this splash art?\nEvery guess zooms out a little.",
  ).setImage("attachment://guess_splash.jpg");
  add_cited_champions(embed, state.progress.guesses);

  return {
    embeds: [embed],
    files: [new AttachmentBuilder(image, { name: "guess_splash.jpg" })],
  };
}
