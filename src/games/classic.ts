import path from "path";
import champions_data from "../data/champions_data.json";
import { execute as quote_execute } from "./quote";
import {
  buildClassicImage,
  type CellStatus,
  type ClassicGuess,
} from "../functions/canvas";
import {
  EmbedBuilder,
  AttachmentBuilder,
  ChatInputCommandInteraction,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";

import { Embed_classic_win } from "../functions/embeds";

type ChampionData = {
  name: string;
  resource: string;
  genre: string;
  gender: string;
  attackType: string;
  releaseDate: number;
  region: string;
  lane: string;
};

const COLUMNS = [
  "gender",
  "lane",
  "genre",
  "resource",
  "attackType",
  "region",
  "releaseDate",
];

function compareField(guess: string, answer: string): CellStatus {
  const guess_values = guess
    .toLowerCase()
    .split(",")
    .map((value) => value.trim());
  const answer_values = answer
    .toLowerCase()
    .split(",")
    .map((value) => value.trim());
  if (
    guess_values.every((value) => answer_values.includes(value)) &&
    answer_values.every((value) => guess_values.includes(value))
  )
    return "correct";
  if (guess_values.some((value) => answer_values.includes(value)))
    return "partial";
  return "wrong";
}

function compareYear(guess: number, answer: number): CellStatus {
  if (guess === answer) return "correct";
  if (Math.abs(guess - answer) <= 3) return "partial";
  return "wrong";
}

function yearArrow(guess: number, answer: number): string {
  if (guess === answer) return "";
  return guess > answer ? " ↓" : " ↑";
}

function buildEmbed(has_results: boolean): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(0x665fd5)
    .setTitle(":video_game: Loldle of the day")
    .setDescription(
      "Which champion am I ?\nType a champion name to start guessing.",
    )
    .setFooter({
      text: "🟩 correct · 🟨 partial · 🟥 wrong — Send the champion's name to guess.",
    });

  if (has_results) embed.setImage("attachment://classic_result.png");

  return embed;
}

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.inGuild()) return;

  const random_champion_index = Math.floor(
    Math.random() * champions_data.length,
  );
  const target_champion = champions_data[random_champion_index] as ChampionData;

  console.log(`Champion choisi : ${target_champion.name}`);

  const surrender_button = new ButtonBuilder()
    .setCustomId("surrender")
    .setLabel("/ff")
    .setStyle(ButtonStyle.Danger);

  const row_surrender = new ActionRowBuilder<ButtonBuilder>().addComponents(
    surrender_button,
  );

  await interaction.reply({
    embeds: [buildEmbed(false)],
    components: [row_surrender],
  });

  const replyMessage = await interaction.fetchReply();
  const channel = interaction.channel;
  if (!channel || !("createMessageCollector" in channel)) return;

  const guesses: ClassicGuess[] = [];

  const message_collector = channel.createMessageCollector({
    filter: (message) => message.author.id === interaction.user.id,
  });

  const button_collector = replyMessage.createMessageComponentCollector({
    filter: (button_interaction) =>
      button_interaction.customId === "surrender" &&
      button_interaction.user.id === interaction.user.id,
  });

  function stopAll() {
    message_collector.stop();
    button_collector.stop();
  }

  button_collector.on("collect", async (button_interaction) => {
    await button_interaction.deferUpdate();
    if (button_interaction.customId === "surrender") {
      await replyMessage.edit({ components: [] });
      stopAll();
      await quote_execute(interaction);
    }
  });

  message_collector.on("collect", async (message) => {
    const input = message.content.toLowerCase();

    const guessed_champion = champions_data.find(
      (champion) => champion.name.toLowerCase() === input,
    ) as ChampionData | undefined;

    if (
      !guessed_champion ||
      guesses.some((entry) => entry.name.toLowerCase() === input)
    ) {
      await message.delete().catch(() => null);
      return;
    }

    const results: CellStatus[] = [
      compareField(guessed_champion.gender, target_champion.gender),
      compareField(guessed_champion.lane, target_champion.lane),
      compareField(guessed_champion.genre, target_champion.genre),
      compareField(guessed_champion.resource, target_champion.resource),
      compareField(guessed_champion.attackType, target_champion.attackType),
      compareField(guessed_champion.region, target_champion.region),
      compareYear(guessed_champion.releaseDate, target_champion.releaseDate),
    ];

    const values = [
      guessed_champion.gender,
      guessed_champion.lane
        .split(",")
        .map((value) => value.trim())
        .join(", "),
      guessed_champion.genre
        .split(",")
        .map((value) => value.trim())
        .join(", "),
      guessed_champion.resource,
      guessed_champion.attackType,
      guessed_champion.region
        .split(",")
        .map((value) => value.trim())
        .join(", "),
      String(guessed_champion.releaseDate) +
        yearArrow(guessed_champion.releaseDate, target_champion.releaseDate),
    ];

    const file_name = guessed_champion.name
      .replace(/'/g, "")
      .replace(/\s+/g, "");
    guesses.push({ name: guessed_champion.name, results, values, file_name });

    const canvas_image_buffer = await buildClassicImage(guesses);
    const attachment = new AttachmentBuilder(canvas_image_buffer, {
      name: "classic_result.png",
    });

    await replyMessage.edit({
      embeds: [buildEmbed(true)],
      files: [attachment],
      components: [row_surrender],
      attachments: [],
    });

    await message.delete().catch(() => null);

    if (
      guessed_champion.name.toLowerCase() === target_champion.name.toLowerCase()
    ) {
      await replyMessage.edit({ components: [] });

      const champion_file_name = target_champion.name
        .replace(/'/g, "")
        .replace(/\s+/g, "");
      const champion_icon = new AttachmentBuilder(
        path.join(__dirname, `../data/champion_icon/${champion_file_name}.png`),
        { name: "champion_icon.png" },
      );

      if ("send" in message.channel) {
        await message.channel.send({
          embeds: [Embed_classic_win(target_champion.name)],
          files: [champion_icon],
        });
      }

      stopAll();
      await quote_execute(interaction);
    }
  });
}
