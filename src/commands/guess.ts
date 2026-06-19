import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  AutocompleteInteraction,
  MessageFlags,
} from "discord.js";
import champions_data from "../data/champions_data.json";
import { has_active_game } from "../functions/active_game_registry";

export const command = new SlashCommandBuilder()
  .setName("guess")
  .setDescription("Guess the current champion.")
  .addStringOption((option) =>
    option
      .setName("champion")
      .setDescription("The champion's name")
      .setRequired(true)
      .setAutocomplete(true),
  );

export async function autocomplete(
  interaction: AutocompleteInteraction,
): Promise<void> {
  try {
    const focusedValue = interaction.options.getFocused().toLowerCase();

    const suggestions = champions_data
      .filter((champion) =>
        champion.name.toLowerCase().startsWith(focusedValue),
      )
      .slice(0, 25)
      .map((champion) => ({ name: champion.name, value: champion.name }));

    await interaction.respond(suggestions);
  } catch {
    await interaction.respond([]).catch(() => null);
  }
}

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const userId = interaction.user.id;
  const channelId = interaction.channelId;

  if (!has_active_game(userId, channelId)) {
    await interaction.reply({
      content: "No active game. Use `/loldle` to start one!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
}
