import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { surrender_active } from "../games/session";

export const command = new SlashCommandBuilder()
  .setName("surrender")
  .setDescription("Give up the current mode and reveal its champion.");

export async function execute(interaction: ChatInputCommandInteraction) {
  await surrender_active(interaction);
}
