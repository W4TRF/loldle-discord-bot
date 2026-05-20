import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";

export const command = new SlashCommandBuilder()
    .setName("help")
    .setDescription("help");

export async function execute(interaction: ChatInputCommandInteraction) {
    await interaction.reply("...");
}