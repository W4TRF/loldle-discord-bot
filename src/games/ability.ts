import path from "path";
import sharp from "sharp";
import champions_data from "../data/champions_data.json";
import { execute as emojis_execute } from "./emojis";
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

import {
  Embed_ability,
  Embed_ability_win,
  Embed_ability_win_correct,
  Embed_ability_win_wrong,
} from "../functions/embeds";

async function getAttachments() {
  const randomIndex_champ = Math.floor(Math.random() * champions_data.length);
  const champion_info = champions_data[randomIndex_champ];
  const champion_name = champion_info.name;

  console.log(`Champion choisi : ${champion_name}`);

  const file_name = champion_name.replace(/'/g, "").replace(/\s+/g, "");

  const spells = ["E", "Q", "W", "R", "Passive"];
  const randomIndex_spell = Math.floor(Math.random() * spells.length);
  const random_spell = spells[randomIndex_spell];
  console.log(`${random_spell}`);

  const rotate_degree = [0, 90, 180, 270];
  const randomIndex_rotate = Math.floor(Math.random() * rotate_degree.length);
  const random_rotate = rotate_degree[randomIndex_rotate];

  const champion_icon = new AttachmentBuilder(
    path.join(__dirname, `../data/champion_icon/${file_name}.png`),
    { name: "champion_icon.png" },
  );

  const modif_spell = await sharp(
    path.join(
      __dirname,
      `../data/champion_spells/${file_name}_${random_spell}.png`,
    ),
  )
    .grayscale()
    .rotate(random_rotate)
    .toBuffer();

  const spell = new AttachmentBuilder(modif_spell, { name: "guess_spell.png" });

  return { spell, champion_icon, champion_name, random_spell };
}

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.inGuild()) return;

  const { spell, champion_name, champion_icon, random_spell } =
    await getAttachments();

  const surrender_button = new ButtonBuilder()
    .setCustomId("surrender")
    .setLabel("/ff")
    .setStyle(ButtonStyle.Danger);

  const spell_button_E = new ButtonBuilder()
    .setCustomId("spell_E")
    .setLabel("E")
    .setStyle(ButtonStyle.Primary);

  const spell_button_Q = new ButtonBuilder()
    .setCustomId("spell_Q")
    .setLabel("Q")
    .setStyle(ButtonStyle.Primary);

  const spell_button_W = new ButtonBuilder()
    .setCustomId("spell_W")
    .setLabel("W")
    .setStyle(ButtonStyle.Primary);

  const spell_button_R = new ButtonBuilder()
    .setCustomId("spell_R")
    .setLabel("R")
    .setStyle(ButtonStyle.Primary);

  const spell_button_Passive = new ButtonBuilder()
    .setCustomId("spell_Passive")
    .setLabel("Passive")
    .setStyle(ButtonStyle.Primary);

  const row_surrender = new ActionRowBuilder<ButtonBuilder>().addComponents(
    surrender_button,
  );

  const row_spells = new ActionRowBuilder<ButtonBuilder>().addComponents(
    spell_button_Passive,
    spell_button_Q,
    spell_button_W,
    spell_button_E,
    spell_button_R,
  );

  const replyMessage = await interaction.followUp({
    embeds: [Embed_ability()],
    files: [spell],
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

  button_collector.on("collect", async (i) => {
    await i.deferUpdate();
    if (i.customId === "surrender") {
      await replyMessage.edit({ components: [] });
      author_message.stop();
      button_collector.stop();
      await emojis_execute(interaction);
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
        .setThumbnail("attachment://guess_spell.png")
        .setFooter({ text: "Send the champion's name to guess." });

      for (const name of list_champ_name) {
        embed_list.addFields({ name: " ", value: `- ${name}`, inline: false });
      }

      await replyMessage.edit({ embeds: [embed_list], files: [spell] });

      const win_message = await m.reply({
        embeds: [Embed_ability_win(champion_name)],
        files: [champion_icon],
        components: [row_spells, row_surrender],
      });
      await m.delete().catch(() => null);

      author_message.stop();
      button_collector.stop();

      const spell_collector = win_message.createMessageComponentCollector({
        filter: (i) =>
          [
            "spell_Passive",
            "spell_Q",
            "spell_W",
            "spell_E",
            "spell_R",
            "surrender",
          ].includes(i.customId) && i.user.id === interaction.user.id,
      });

      spell_collector.on("collect", async (i) => {
        await i.deferUpdate();

        if (i.customId === "surrender") {
          await win_message.edit({ components: [] });
          spell_collector.stop();
          await emojis_execute(interaction);
          return;
        }

        if (i.customId === `spell_${random_spell}`) {
          await win_message.edit({
            embeds: [Embed_ability_win_correct(champion_name, random_spell)],
            components: [],
          });
        } else {
          await win_message.edit({
            embeds: [Embed_ability_win_wrong(champion_name, random_spell)],
            components: [],
          });
        }
        spell_collector.stop();
        await emojis_execute(interaction);
      });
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
          .setThumbnail("attachment://guess_spell.png")
          .setFooter({ text: "Send the champion's name to guess." });

        for (const name of list_champ_name) {
          embed_list.addFields({
            name: " ",
            value: `- ${name}`,
            inline: false,
          });
        }

        await replyMessage.edit({ embeds: [embed_list], files: [spell] });
      }
      await m.delete().catch(() => null);
    }
  });
}
