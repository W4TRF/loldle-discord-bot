import path from "path";
import * as fs from "fs";
import champions_data from "../data/champions_data.json";
import { execute as ability_execute } from "./ability";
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

import { Embed_quote, Embed_quote_win } from "../functions/embeds";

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
  const files = fs
    .readdirSync(champFolder)
    .filter((f) => f.endsWith(".mp3") || f.endsWith(".ogg"));
  const randomFile = files[Math.floor(Math.random() * files.length)];
  const champion_quote = path.join(champFolder, randomFile);

  const quote = new AttachmentBuilder(champion_quote, {
    name: "guess_quote.ogg",
  });

  return { quote, champion_icon, champion_name };
}

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.inGuild()) return;

  const { quote, champion_name, champion_icon } = await getAttachments();

  const surrender_button = new ButtonBuilder()
    .setCustomId("surrender")
    .setLabel("/ff")
    .setStyle(ButtonStyle.Danger);

  const row_surrender = new ActionRowBuilder<ButtonBuilder>().addComponents(
    surrender_button,
  );

  await interaction.reply({
    embeds: [Embed_quote()],
    files: [quote],
    components: [row_surrender],
  });

  const replyMessage = await interaction.fetchReply();
  const channel = interaction.channel as TextChannel;

  const author_message = channel.createMessageCollector({
    filter: (m: Message) => m.author.id === interaction.user.id,
  });

  const button_collector = replyMessage.createMessageComponentCollector({
    filter: (i) =>
      i.customId === "surrender" && i.user.id === interaction.user.id,
  });

  button_collector.on("collect", async (i) => {
    await i.deferUpdate();
    if (i.customId === "surrender") {
      await replyMessage.edit({ components: [] });
      author_message.stop();
      button_collector.stop();
      await ability_execute(interaction);
    }
  });

  let list_champ_name: string[] = [];

  author_message.on("collect", async (m: Message) => {
    const m_champ_name: string = m.content.toLowerCase();

    if (m.content.toLowerCase() === champion_name.toLowerCase()) {
      list_champ_name.push(m_champ_name);

      const embed_list = new EmbedBuilder()
        .setColor(0x665fd5)
        .setTitle(":video_game: Loldle of the day")
        .setDescription("Which champion am i ?")
        .addFields({
          name: "List of champions cited :",
          value: " ",
          inline: false,
        })
        .setFooter({ text: "Send the champion's name to guess." });

      for (const name of list_champ_name) {
        embed_list.addFields({ name: " ", value: `- ${name}`, inline: false });
      }

      await replyMessage.edit({
        embeds: [embed_list],
        files: [quote],
        attachments: [],
      });

      await m.reply({
        embeds: [Embed_quote_win(champion_name)],
        files: [champion_icon],
      });
      await m.delete().catch(() => null);

      author_message.stop();
      button_collector.stop();
      await ability_execute(interaction);
    } else {
      if (
        champions_data.some(
          (champ) => champ.name.toLowerCase() === m_champ_name,
        ) &&
        !list_champ_name.includes(m_champ_name)
      ) {
        list_champ_name.push(m_champ_name);

        const embed_list = new EmbedBuilder()
          .setColor(0x665fd5)
          .setTitle(":video_game: Loldle of the day")
          .setDescription("Which champion am i ?")
          .addFields({
            name: "List of champions cited :",
            value: " ",
            inline: false,
          })
          .setFooter({ text: "Send the champion's name to guess." });

        for (const name of list_champ_name) {
          embed_list.addFields({
            name: " ",
            value: `- ${name}`,
            inline: false,
          });
        }

        await replyMessage.edit({
          embeds: [embed_list],
          files: [quote],
          attachments: [],
        });
      }
      await m.delete().catch(() => null);
    }
  });
}
