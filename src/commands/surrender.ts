import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  MessageFlags,
} from "discord.js";
import { has_active_game } from "../functions/active_game_registry";

export const command = new SlashCommandBuilder()
  .setName("surrender")
  .setDescription("Surrender the current game session.");

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const userId = interaction.user.id;
  const channelId = interaction.channelId;

  if (!has_active_game(userId, channelId)) {
    await interaction.reply({
      content: "No active game to surrender. Use `/loldle` to start one!",
      flags: MessageFlags.Ephemeral,
    });
  }
}
