import path from "path";
import champions_data from "../data/champions_data.json";
import { execute as splash_execute } from "./splash";
import {
  EmbedBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
} from "discord.js";
import { Embed_emojis_win } from "../functions/embeds";
import { startGuessCollector } from "../functions/guess_collector";
import {
  register_stop_callback,
  unregister_stop_callback,
} from "../functions/stop_game_registry";

async function getAttachments() {
  const randomIndex_champ = Math.floor(Math.random() * champions_data.length);
  const champion_info = champions_data[randomIndex_champ];
  const champion_name = champion_info.name;

  console.log(`Champion choisi : ${champion_name}`);

  const file_name = champion_name.replace(/'/g, "").replace(/\s+/g, "");

  const champion_icon = new AttachmentBuilder(
    path.join(__dirname, `../data/champion_icon/${file_name}.png`),
    { name: "champion_icon.png" },
  );

  const champions_emojis: string[] = [...champion_info.emojis];

  return { champions_emojis, champion_icon, champion_name };
}

function buildGameEmbed(
  visibleEmojis: string[],
  citedChampionNames: Set<string>,
): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(0x665fd5)
    .setTitle(":video_game: Loldle of the day")
    .setDescription(`Which champion am I ?\n\n${visibleEmojis.join("  ")}`)
    .setFooter({ text: "Use /guess to submit." });

  if (citedChampionNames.size > 0) {
    embed.addFields({
      name: "Champions cited :",
      value: [...citedChampionNames].map((n) => `- ${n}`).join("\n"),
      inline: false,
    });
  }

  return embed;
}

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.inGuild()) return;

  const { champions_emojis, champion_name, champion_icon } =
    await getAttachments();

  let revealedCount = 1;
  const visibleEmojis = [
    champions_emojis[0],
    ...champions_emojis.slice(1).map(() => ":grey_question:"),
  ];

  const surrender_button = new ButtonBuilder()
    .setCustomId("surrender")
    .setLabel("/ff")
    .setStyle(ButtonStyle.Danger);

  const row_surrender = new ActionRowBuilder<ButtonBuilder>().addComponents(
    surrender_button,
  );

  const citedChampionNames = new Set<string>();

  const replyMessage = await interaction.followUp({
    embeds: [buildGameEmbed(visibleEmojis, citedChampionNames)],
    components: [row_surrender],
  });

  const stopGuessCollector = startGuessCollector(
    interaction.client,
    interaction.user.id,
    interaction.channelId,
    async (championName: string) => {
      const input = championName.toLowerCase();

      const isValidChamp = champions_data.some(
        (champ) => champ.name.toLowerCase() === input,
      );

      if (!isValidChamp || citedChampionNames.has(input)) return;

      citedChampionNames.add(input);

      if (input === champion_name.toLowerCase()) {
        for (let i = 0; i < champions_emojis.length; i++) {
          visibleEmojis[i] = champions_emojis[i];
        }

        await replyMessage.edit({
          embeds: [buildGameEmbed(visibleEmojis, citedChampionNames)],
          components: [],
        });

        const channel = interaction.channel;
        if (channel && "send" in channel) {
          await channel.send({
            embeds: [Embed_emojis_win(champion_name)],
            files: [champion_icon],
          });
        }

        stopAll();
        await splash_execute(interaction);
        return;
      }

      if (revealedCount < champions_emojis.length) {
        visibleEmojis[revealedCount] = champions_emojis[revealedCount];
        revealedCount++;
      }

      await replyMessage.edit({
        embeds: [buildGameEmbed(visibleEmojis, citedChampionNames)],
      });
    },
  );

  const button_collector = replyMessage.createMessageComponentCollector({
    filter: (i) =>
      i.customId === "surrender" && i.user.id === interaction.user.id,
  });

  function stopAll(): void {
    stopGuessCollector();
    button_collector.stop();
    unregister_stop_callback(interaction.user.id, interaction.channelId);
  }

  register_stop_callback(
    interaction.user.id,
    interaction.channelId,
    async () => {
      try {
        await replyMessage.edit({ components: [] });
      } finally {
        stopAll();
      }
    },
  );

  button_collector.on("collect", async (i) => {
    await i.deferUpdate();
    if (i.customId === "surrender") {
      try {
        await replyMessage.edit({ components: [] });
      } finally {
        stopAll();
      }
      await splash_execute(interaction);
    }
  });
}
