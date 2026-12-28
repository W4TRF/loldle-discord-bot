import {
  SlashCommandBuilder,
  AutocompleteInteraction,
  ChatInputCommandInteraction,
} from "discord.js";
import { champions, normalize } from "../functions/champions";
import { current_day } from "../functions/day";
import { active_state, guess } from "../games/session";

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

export async function execute(interaction: ChatInputCommandInteraction) {
  await guess(interaction, interaction.options.getString("champion", true));
}

export function suggest(input: string, already_tried: string[]): string[] {
  const search = normalize(input);
  return champions
    .map((champion) => champion.name)
    .filter(
      (name) =>
        !already_tried.includes(name) &&
        (normalize(name).startsWith(search) ||
          name.split(" ").some((word) => normalize(word).startsWith(search))),
    )
    .slice(0, 25);
}

export async function autocomplete(
  interaction: AutocompleteInteraction,
): Promise<void> {
  try {
    const state = active_state(interaction.user.id, current_day());
    const names = suggest(
      interaction.options.getFocused(),
      state?.progress.guesses ?? [],
    );
    await interaction.respond(names.map((name) => ({ name, value: name })));
  } catch {
    await interaction.respond([]).catch(() => null);
  }
}
