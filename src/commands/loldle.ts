import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { execute as ability_guess } from "../games/ability";

export const command = new SlashCommandBuilder()
    .setName("loldle")
    .setDescription("Loldle is an online game inspired by Wordle, where you guess a new LoL champion daily using clues.");

export async function execute(interaction: ChatInputCommandInteraction) {
    await ability_guess(interaction);
}