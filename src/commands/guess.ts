import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";

export const command = new SlashCommandBuilder()
  .setName("guess")
  .setDescription("Guess the champion command.");

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.reply("...");
}
