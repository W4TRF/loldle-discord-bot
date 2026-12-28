import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  InteractionContextType,
} from "discord.js";
import { guild_ranking } from "../database/database";

export const command = new SlashCommandBuilder()
  .setName("leaderboard")
  .setDescription("Top players of this server.")
  .setContexts(InteractionContextType.Guild);

const MEDALS = ["🥇", "🥈", "🥉"];

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.guildId) return;

  const lines = guild_ranking(interaction.guildId, 10).map(
    ({ user_id, wins, average }, index) =>
      `${MEDALS[index] ?? `**${index + 1}.**`} <@${user_id}> — ${wins} ${wins === 1 ? "win" : "wins"}, ${average.toFixed(1)} guesses on average`,
  );
  await interaction.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(0x665fd5)
        .setTitle(":trophy: Leaderboard")
        .setDescription(
          lines.join("\n") || "Nobody has won yet. Use `/loldle` to play!",
        ),
    ],
  });
}
