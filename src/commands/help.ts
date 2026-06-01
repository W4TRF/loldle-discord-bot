import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";

export const command = new SlashCommandBuilder()
  .setName("help")
  .setDescription("Command to get information about the bot and its commands.");

export async function execute(interaction: ChatInputCommandInteraction) {
  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(" LoLdle Bot — Help")
    .setDescription(
      "A League of Legends guessing game directly in your Discord server.\n" +
        "Each round, guess the champion from a different clue.",
    )
    .addFields(
      {
        name: "\u200B",
        value: "▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬",
        inline: false,
      },
      {
        name: ":floppy_disk:  Commands",
        value:
          "• `/loldle` — Start a new game\n" +
          "• `/leaderboard` — View the server leaderboard\n" +
          "• `/player_statistic` — View a player's statistics\n" +
          "• `/help` — Show this menu",
        inline: false,
      },
      {
        name: "\u200B",
        value: "▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬",
        inline: false,
      },
      {
        name: "📋  How to play",
        value:
          "• Each game consists of multiple rounds\n" +
          "• Each round gives you a different clue about a champion\n" +
          "• Type the champion's name in the chat to guess\n" +
          "• Press `/ff` to surrender the current round\n" +
          "• Complete all rounds to get the best score",
        inline: false,
      },
      {
        name: "\u200B",
        value: "▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬",
        inline: false,
      },
      {
        name: "🔧  Support",
        value:
          "Having an issue or a suggestion?\n• [Contact support](https://help.mee6.xyz/en/)",
        inline: false,
      },
    )
    .setFooter({ text: "LoLdle Bot • Good luck, summoner!" });

  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}
