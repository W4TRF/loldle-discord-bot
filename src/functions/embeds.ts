import { EmbedBuilder } from "discord.js";
import type { SpellSlot } from "./champions";
import type { Mode } from "../database/database";

const COLOR_GAME = 0x665fd5;
const COLOR_WIN = 0x57f287;
const COLOR_LOSS = 0xed4245;

export const MODE_LABELS: Record<Mode, string> = {
  classic: "Classic",
  quote: "Quote",
  ability: "Ability",
  emoji: "Emoji",
  splash: "Splash",
};

export function Embed_game(mode: Mode, number: number, description: string) {
  return new EmbedBuilder()
    .setColor(COLOR_GAME)
    .setTitle(
      `:video_game: Loldle of the day — ${MODE_LABELS[mode]} #${number}`,
    )
    .setDescription(description)
    .setFooter({ text: "Use /guess to submit your answer." });
}

export function add_cited_champions(embed: EmbedBuilder, guesses: string[]) {
  if (guesses.length === 0) return embed;

  let value = "";
  for (const guess of [...guesses].reverse()) {
    const line = `- ${guess}\n`;
    if (value.length + line.length > 1000) {
      value += "…";
      break;
    }
    value += line;
  }
  return embed.addFields({
    name: `Champions cited (${guesses.length}):`,
    value,
    inline: false,
  });
}

export function Embed_win(
  champion_name: string,
  tries: number,
  winners: number,
) {
  return new EmbedBuilder()
    .setColor(COLOR_WIN)
    .setTitle("GG WP !!")
    .setDescription(
      `You guessed ${champion_name} in ${tries} ${tries === 1 ? "try" : "tries"}! :tada:`,
    )
    .setThumbnail("attachment://champion_icon.png")
    .setFooter({
      text: `${winners} ${winners === 1 ? "player" : "players"} found it today`,
    });
}

export function Embed_surrender(champion_name: string) {
  return new EmbedBuilder()
    .setColor(COLOR_LOSS)
    .setTitle("Surrendered")
    .setDescription(`The champion was ${champion_name}.`)
    .setThumbnail("attachment://champion_icon.png");
}

export function add_ability_bonus(
  embed: EmbedBuilder,
  answer: SpellSlot,
  choice: SpellSlot | null,
) {
  if (!choice) {
    return embed.addFields({
      name: "Bonus question",
      value: "Which spell is it?",
    });
  }
  return embed.addFields({
    name: choice === answer ? "Correct!" : "Wrong!",
    value: `It was the spell ${answer}.`,
  });
}

export function Embed_clue(title: string, description?: string) {
  const embed = new EmbedBuilder().setColor(COLOR_GAME).setTitle(title);
  return description ? embed.setDescription(description) : embed;
}

export function Embed_summary(number: number, description: string) {
  return new EmbedBuilder()
    .setColor(COLOR_GAME)
    .setTitle(`:trophy: Loldle of the day #${number}`)
    .setDescription(description);
}
