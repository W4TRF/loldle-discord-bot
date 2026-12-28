import { AttachmentBuilder } from "discord.js";
import { buildClassicImage, type ClassicGuess } from "../functions/canvas";
import { find_champion, icon_path, voice_path } from "../functions/champions";
import { Embed_clue, Embed_game } from "../functions/embeds";
import { build_spell, build_splash } from "../functions/images";
import { compare_champions } from "../functions/rules";
import { is_over, type GameState, type GameView } from "./types";

const MAXIMUM_ROWS = 15;

export async function render(state: GameState): Promise<GameView> {
  const { champion, progress, number } = state;
  const embed = Embed_game(
    "classic",
    number,
    "Which champion am I ?\nUse `/guess <champion>` to start guessing.",
  );
  const view: GameView = { embeds: [embed], files: [] };

  const tries = progress.guesses.length;
  if (tries > 0) {
    const rows = [...progress.guesses]
      .reverse()
      .slice(0, MAXIMUM_ROWS)
      .flatMap((name): ClassicGuess[] => {
        const guess = find_champion(name);
        if (!guess) return [];
        return [
          {
            name: guess.name,
            icon: icon_path(guess),
            ...compare_champions(guess, champion),
          },
        ];
      });
    embed.setImage("attachment://classic_result.png").setFooter({
      text: `${tries} ${tries === 1 ? "try" : "tries"} — 🟩 correct · 🟧 partial · 🟥 wrong · ↑↓ the answer is newer or older`,
    });
    view.files.push(
      new AttachmentBuilder(await buildClassicImage(rows), {
        name: "classic_result.png",
      }),
    );
  }

  await add_clues(state, view);
  return view;
}

async function add_clues(state: GameState, view: GameView): Promise<void> {
  const { champion, progress, puzzle } = state;
  const { quote, spell, splash } = puzzle.details;
  const over = is_over(state);

  if (progress.clues.includes("quote") && quote) {
    view.embeds.push(
      Embed_clue(":speech_balloon: Quote clue", `"${quote.text}"`),
    );
    if (over) {
      view.files.push(
        new AttachmentBuilder(voice_path(champion, quote.file), {
          name: "quote.mp3",
        }),
      );
    }
  }

  if (progress.clues.includes("ability") && spell) {
    view.embeds.push(
      Embed_clue(
        ":fire: Ability clue",
        over ? `${champion.name} — ${spell.slot}` : undefined,
      ).setThumbnail("attachment://clue_spell.png"),
    );
    view.files.push(
      new AttachmentBuilder(
        await build_spell(champion, spell, { gray: false, rotate: false }),
        { name: "clue_spell.png" },
      ),
    );
  }

  if (progress.clues.includes("splash") && splash) {
    view.embeds.push(
      Embed_clue(":frame_photo: Splash clue").setImage(
        "attachment://clue_splash.jpg",
      ),
    );
    view.files.push(
      new AttachmentBuilder(await build_splash(splash, over ? "full" : 0), {
        name: "clue_splash.jpg",
      }),
    );
  }
}
