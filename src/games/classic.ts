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
import { startGuessCollector } from "../functions/guess_collector";
import {
  register_active_game,
  has_active_game,
} from "../functions/active_game_registry";
import {
  register_stop_callback,
  unregister_stop_callback,
} from "../functions/stop_game_registry";

type ChampionData = {
  name: string;
  gender: string;
  lane: string[];
  species: string[];
  resource: string;
  attackType: string[];
  releaseDate: string;
  region: string[];
};

function extractYear(dateStr: string): number {
  return new Date(dateStr).getFullYear();
}

function compareArrayField(guess: string[], answer: string[]): CellStatus {
  const g = guess.map((v) => v.toLowerCase());
  const a = answer.map((v) => v.toLowerCase());
  if (g.every((v) => a.includes(v)) && a.every((v) => g.includes(v)))
    return "correct";
  if (g.some((v) => a.includes(v))) return "partial";
  return "wrong";
}

function compareStringField(guess: string, answer: string): CellStatus {
  return guess.toLowerCase() === answer.toLowerCase() ? "correct" : "wrong";
}

function compareYear(guessDate: string, answerDate: string): CellStatus {
  const guess = extractYear(guessDate);
  const answer = extractYear(answerDate);
  if (guess === answer) return "correct";
  if (Math.abs(guess - answer) <= 1) return "partial";
  return "wrong";
}

function yearArrow(guessDate: string, answerDate: string): string {
  const guess = extractYear(guessDate);
  const answer = extractYear(answerDate);
  if (guess === answer) return "";
  return guess > answer ? " ↓" : " ↑";
}

function buildEmbed(has_results: boolean): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(0x665fd5)
    .setTitle(":video_game: Loldle of the day")
    .setDescription(
      "Which champion am I ?\nUse `/guess <champion>` to start guessing.",
    )
    .setFooter({
      text: "🟩 correct · 🟨 partial · 🟥 wrong — Use /guess to submit.",
    });

  if (has_results) embed.setImage("attachment://classic_result.png");

  return embed;
}

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.inGuild()) return;

  if (has_active_game(interaction.user.id, interaction.channelId)) {
    await interaction.reply({
      content:
        "A game is already in progress! Use `/surrender` to end it first.",
      flags: 64,
    });
    return;
  }
  register_active_game(interaction.user.id, interaction.channelId);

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

  const { resource } = await interaction.reply({
    embeds: [buildEmbed(false)],
    components: [row_surrender],
    withResponse: true,
  });

  const replyMessage = resource?.message;
  if (!replyMessage) return;

  const guesses: ClassicGuess[] = [];
  const citedChampionNames = new Set<string>();

  const stopGuessCollector = startGuessCollector(
    interaction.client,
    interaction.user.id,
    interaction.channelId,
    async (championName: string) => {
      const input = championName.toLowerCase();

      const guessed_champion = champions_data.find(
        (champion) => champion.name.toLowerCase() === input,
      ) as ChampionData | undefined;

      if (!guessed_champion || citedChampionNames.has(input)) return;

      citedChampionNames.add(input);

      const results: CellStatus[] = [
        compareStringField(guessed_champion.gender, target_champion.gender),
        compareArrayField(guessed_champion.lane, target_champion.lane),
        compareArrayField(guessed_champion.species, target_champion.species),
        compareStringField(guessed_champion.resource, target_champion.resource),
        compareArrayField(
          guessed_champion.attackType,
          target_champion.attackType,
        ),
        compareArrayField(guessed_champion.region, target_champion.region),
        compareYear(guessed_champion.releaseDate, target_champion.releaseDate),
      ];

      const values = [
        guessed_champion.gender,
        guessed_champion.lane.join(", "),
        guessed_champion.species.join(", "),
        guessed_champion.resource,
        guessed_champion.attackType.join(", "),
        guessed_champion.region.join(", "),
        String(extractYear(guessed_champion.releaseDate)) +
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

      if (
        guessed_champion.name.toLowerCase() ===
        target_champion.name.toLowerCase()
      ) {
        await replyMessage.edit({ components: [] });
        stopAll();

        const champion_file_name = target_champion.name
          .replace(/'/g, "")
          .replace(/\s+/g, "");
        const champion_icon = new AttachmentBuilder(
          path.join(
            __dirname,
            `../data/champion_icon/${champion_file_name}.png`,
          ),
          { name: "champion_icon.png" },
        );

        const channel = interaction.channel;
        if (channel && "send" in channel) {
          await channel.send({
            embeds: [Embed_classic_win(target_champion.name)],
            files: [champion_icon],
          });
        }

        await quote_execute(interaction);
      }
    },
  );

  const button_collector = replyMessage.createMessageComponentCollector({
    filter: (button_interaction) =>
      button_interaction.customId === "surrender" &&
      button_interaction.user.id === interaction.user.id,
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

  button_collector.on("collect", async (button_interaction) => {
    await button_interaction.deferUpdate();
    if (button_interaction.customId === "surrender") {
      try {
        await replyMessage.edit({ components: [] });
      } finally {
        stopAll();
      }
      await quote_execute(interaction);
    }
  });
}
