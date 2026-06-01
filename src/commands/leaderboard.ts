import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";

export const command = new SlashCommandBuilder()
  .setName("leaderboard")
  .setDescription(
    "Leaderboard command to display the top players and their scores.",
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.reply("...");
}
