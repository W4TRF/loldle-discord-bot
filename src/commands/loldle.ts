import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { MODES, type Mode } from "../database/database";
import { MODE_LABELS } from "../functions/embeds";
import { start_game } from "../games/session";

export const command = new SlashCommandBuilder()
  .setName("loldle")
  .setDescription("Guess the League of Legends champions of the day.")
  .addStringOption((option) =>
    option
      .setName("mode")
      .setDescription("The mode to play. By default, the next unfinished one.")
      .addChoices(
        ...MODES.map((mode) => ({ name: MODE_LABELS[mode], value: mode })),
      ),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await start_game(interaction, interaction.options.getString("mode") as Mode);
}
