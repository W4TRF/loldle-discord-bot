import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";

export const command = new SlashCommandBuilder()
  .setName("surrender")
  .setDescription("Surrender the current game.");

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.reply("...");
}
