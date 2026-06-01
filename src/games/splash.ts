import { ChatInputCommandInteraction, TextChannel } from "discord.js";

export async function execute(interaction: ChatInputCommandInteraction) {
  const channel = interaction.channel as TextChannel;
  await channel.send("...");
}
