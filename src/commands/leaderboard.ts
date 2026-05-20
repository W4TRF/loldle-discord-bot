import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";

export const command = new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("leaderboard");

export async function execute(interaction: ChatInputCommandInteraction) {
    await interaction.reply("...");
}