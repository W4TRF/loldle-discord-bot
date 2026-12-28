import { AttachmentBuilder } from "discord.js";
import { voice_path } from "../functions/champions";
import { Embed_game, add_cited_champions } from "../functions/embeds";
import { is_over, wrong_guesses, type GameState, type GameView } from "./types";

const WRONG_GUESSES_BEFORE_AUDIO = 6;

export function audio_unlocked(state: GameState): boolean {
  return is_over(state) || wrong_guesses(state) >= WRONG_GUESSES_BEFORE_AUDIO;
}

export async function render(state: GameState): Promise<GameView> {
  const { champion, progress, puzzle, number } = state;
  const quote = puzzle.details.quote!;
  const unlocked = audio_unlocked(state);
  const remaining = WRONG_GUESSES_BEFORE_AUDIO - wrong_guesses(state);

  const embed = Embed_game("quote", number, "Which champion says this?");
  embed.addFields(
    {
      name: ":speech_balloon: Quote",
      value: `"${quote.text.slice(0, 1000)}"`,
      inline: false,
    },
    {
      name: ":loud_sound: Voice line",
      value: unlocked
        ? "Unlocked: play the attached file."
        : `Unlocks after ${remaining} more wrong ${remaining === 1 ? "guess" : "guesses"}.`,
      inline: false,
    },
  );
  add_cited_champions(embed, progress.guesses);

  const files = unlocked
    ? [
        new AttachmentBuilder(voice_path(champion, quote.file), {
          name: "quote.mp3",
        }),
      ]
    : [];

  return { embeds: [embed], files };
}
