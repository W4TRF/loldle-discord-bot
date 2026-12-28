import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { MODES } from "../database/database";
import { MODE_LABELS } from "../functions/embeds";
import { mode_statistics } from "../functions/statistics";

export const command = new SlashCommandBuilder()
  .setName("player_statistic")
  .setDescription("See your statistics, or those of another player.")
  .addUserOption((option) =>
    option.setName("player").setDescription("The player to look up."),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  const user = interaction.options.getUser("player") ?? interaction.user;
  const embed = new EmbedBuilder()
    .setColor(0x665fd5)
    .setTitle(`Statistics of ${user.displayName}`)
    .setThumbnail(user.displayAvatarURL());

  for (const mode of MODES) {
    const stats = mode_statistics(user.id, mode);
    const one_shot_rate = stats.wins
      ? Math.round((stats.one_shots / stats.wins) * 100)
      : 0;
    embed.addFields({
      name: MODE_LABELS[mode],
      value: [
        `Games won: **${stats.wins}**`,
        `Average guesses: **${stats.average.toFixed(1)}**`,
        `One shots: **${stats.one_shots}** (${one_shot_rate}%)`,
        `Current streak: **${stats.current_streak}** 🔥`,
        `Max streak: **${stats.max_streak}**`,
      ].join("\n"),
      inline: true,
    });
  }
  await interaction.reply({ embeds: [embed] });
}
