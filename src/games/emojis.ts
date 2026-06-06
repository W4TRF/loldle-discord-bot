import path from "path";
import champions_data from "../data/champions_data.json";
import { execute as splash_execute } from "./splash";
import {
  Message,
  EmbedBuilder,
  AttachmentBuilder,
  TextChannel,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
} from "discord.js";

import { Embed_emojis, Embed_emojis_win } from "../functions/embeds";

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
  const champions_emojis: string[] = Array.isArray(champion_info.emojis)
    ? champion_info.emojis
    : [...champion_info.emojis];

  return { champions_emojis, champion_icon, champion_name };
}

function buildGameEmbed(
  visibleEmojis: string[],
  list_champ_name: string[],
): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(0x665fd5)
    .setTitle(":video_game: Loldle of the day")
    .setDescription(`Which champion am I ?\n\n${visibleEmojis.join("  ")}`)
    .setFooter({ text: "Send the champion's name to guess." });

  if (list_champ_name.length > 0) {
    embed.addFields({
      name: "Champions cited :",
      value: list_champ_name.map((n) => `- ${n}`).join("\n"),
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

  const replyMessage = await interaction.followUp({
    embeds: [buildGameEmbed(visibleEmojis, [])],
    components: [row_surrender],
  });

  const channel = interaction.channel as TextChannel;

  const author_message = channel.createMessageCollector({
    filter: (m: Message) => m.author.id === interaction.user.id,
  });

  const button_collector = replyMessage.createMessageComponentCollector({
    filter: (i) =>
      i.customId === "surrender" && i.user.id === interaction.user.id,
  });

  function stopAll() {
    author_message.stop();
    button_collector.stop();
  }

  button_collector.on("collect", async (i) => {
    await i.deferUpdate();
    if (i.customId === "surrender") {
      await replyMessage.edit({ components: [] });
      stopAll();
      await splash_execute(interaction);
    }
  });

  let list_champ_name: string[] = [];

  author_message.on("collect", async (m: Message) => {
    const m_champ_name = m.content.toLowerCase();

    const isValidChamp = champions_data.some(
      (champ) => champ.name.toLowerCase() === m_champ_name,
    );
    const alreadyCited = list_champ_name.includes(m_champ_name);

    if (!isValidChamp || alreadyCited) {
      await m.delete().catch(() => null);
      return;
    }

    if (m_champ_name === champion_name.toLowerCase()) {
      list_champ_name.push(m_champ_name);

      for (let i = 0; i < champions_emojis.length; i++) {
        visibleEmojis[i] = champions_emojis[i];
      }

      await replyMessage.edit({
        embeds: [buildGameEmbed(visibleEmojis, list_champ_name)],
        components: [],
      });

      await m.reply({
        embeds: [Embed_emojis_win(champion_name)],
        files: [champion_icon],
      });
      await m.delete().catch(() => null);

      stopAll();
      await splash_execute(interaction);
      return;
    }

    list_champ_name.push(m_champ_name);

    if (revealedCount < champions_emojis.length) {
      visibleEmojis[revealedCount] = champions_emojis[revealedCount];
      revealedCount++;
    }

    await replyMessage.edit({
      embeds: [buildGameEmbed(visibleEmojis, list_champ_name)],
    });

    await m.delete().catch(() => null);
  });
}
