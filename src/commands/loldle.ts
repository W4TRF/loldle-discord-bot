import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { execute as quote_guess } from "../games/classic";

export const command = new SlashCommandBuilder()
  .setName("loldle")
  .setDescription(
    "Loldle is an online game inspired by Wordle, where you guess a new LoL champion daily using clues.",
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await quote_guess(interaction);
}
