import { SlashCommandBuilder, AutocompleteInteraction } from "discord.js";
import champions_data from "../data/champions_data.json";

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
