import { SlashCommandBuilder } from "discord.js";

export const command = new SlashCommandBuilder()
  .setName("surrender")
  .setDescription("Surrender the current game session.");
