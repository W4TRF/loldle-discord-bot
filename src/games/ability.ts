import { AttachmentBuilder } from "discord.js";
import { Embed_game, add_cited_champions } from "../functions/embeds";
import { build_spell } from "../functions/images";
import { is_over, type GameState, type GameView } from "./types";

export async function render(state: GameState): Promise<GameView> {
  const { champion, player, progress, puzzle, number } = state;
  const over = is_over(state);

  const image = await build_spell(champion, puzzle.details.spell!, {
    gray: player.gray_filter && !over,
    rotate: player.random_rotation && !over,
  });

  const embed = Embed_game(
    "ability",
    number,
    "Which champion has this ability?",
  ).setThumbnail("attachment://guess_spell.png");
  add_cited_champions(embed, progress.guesses);

  return {
    embeds: [embed],
    files: [new AttachmentBuilder(image, { name: "guess_spell.png" })],
  };
}
