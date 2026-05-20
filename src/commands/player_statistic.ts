import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";

export const command = new SlashCommandBuilder()
    .setName("player_statistic")
    .setDescription("player_statistic");

export async function execute(interaction: ChatInputCommandInteraction) {
    await interaction.reply("...");
}