import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";

export const command = new SlashCommandBuilder()
  .setName("player_statistic")
  .setDescription(
    "To see your statistics in the game and your experience points.",
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.reply("...");
}
