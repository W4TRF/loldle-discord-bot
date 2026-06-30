import path from "path";
import * as fs from "fs";
import champions_data from "../data/champions_data.json";
import { execute as ability_execute } from "./ability";
import {
  EmbedBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
} from "discord.js";
import { Embed_quote, Embed_quote_win } from "../functions/embeds";
import { startGuessCollector } from "../functions/guess_collector";
import {
  register_stop_callback,
  unregister_stop_callback,
} from "../functions/stop_game_registry";

interface QuoteEntry {
  file: string;
  quote: string;
}

function extractSpokenText(rawQuote: string): string {
  const match = rawQuote.match(/["\u201c]([^"\u201c\u201d]+)["\u201d]/);
  return (match ? match[1] : rawQuote).trim();
}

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

  const champFolder = path.join(
    __dirname,
    `../data/champion_voice_en/${file_name}`,
  );

  const quotesPath = path.join(champFolder, "quotes.json");

  let quotes: QuoteEntry[];
  try {
    quotes = JSON.parse(fs.readFileSync(quotesPath, "utf-8"));
  } catch (err) {
    throw new Error(
      `Failed to load quotes for champion "${champion_name}" (${quotesPath}): ${err}`,
    );
  }

  const randomEntry = quotes[Math.floor(Math.random() * quotes.length)];

  const champion_quote = new AttachmentBuilder(
    path.join(champFolder, randomEntry.file),
    { name: "guess_quote.ogg" },
  );

  return {
    champion_quote,
    champion_icon,
    champion_name,
    champion_quote_text: extractSpokenText(randomEntry.quote),
  };
}

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.inGuild()) return;

  const { champion_quote, champion_name, champion_icon, champion_quote_text } =
    await getAttachments();

  const surrender_button = new ButtonBuilder()
    .setCustomId("surrender")
    .setLabel("/ff")
    .setStyle(ButtonStyle.Danger);

  const row_surrender = new ActionRowBuilder<ButtonBuilder>().addComponents(
    surrender_button,
  );

  const replyMessage = await interaction.followUp({
    embeds: [Embed_quote(champion_quote_text)],
    files: [champion_quote],
    components: [row_surrender],
  });

  const citedChampionNames = new Set<string>();

  function buildListEmbed(): EmbedBuilder {
    const embed = new EmbedBuilder()
      .setColor(0x665fd5)
      .setTitle(":video_game: Loldle of the day")
      .setDescription("Which champion am I ?")
      .addFields({
        name: ":speech_balloon: Quote",
        value: `"${champion_quote_text}"`,
        inline: false,
      })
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
        await replyMessage.edit({
          embeds: [buildListEmbed()],
          files: [champion_quote],
          attachments: [],
        });

        const channel = interaction.channel;
        if (channel && "send" in channel) {
          await channel.send({
            embeds: [Embed_quote_win(champion_name)],
            files: [champion_icon],
          });
        }

        stopAll();
        await ability_execute(interaction);
        return;
      }

      await replyMessage.edit({
        embeds: [buildListEmbed()],
        files: [champion_quote],
        attachments: [],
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
      await ability_execute(interaction);
    }
  });
}
