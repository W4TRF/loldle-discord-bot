import path from "path";
import sharp from "sharp";
import champions_data from "../data/champions_data.json";
import {
  EmbedBuilder,
  AttachmentBuilder,
  ChatInputCommandInteraction,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import { Embed_splash_win } from "../functions/embeds";
import { startGuessCollector } from "../functions/guess_collector";
import {
  register_stop_callback,
  unregister_stop_callback,
} from "../functions/stop_game_registry";

const image_width = 1215;
const image_height = 717;
const maximum_attempts = 25;
const image_crop_width = 300;
const image_crop_height = 180;

function getCropForStep(step: number, centerX: number, centerY: number) {
  const dezoom_progress = step / maximum_attempts;
  const crop_width = Math.round(
    image_crop_width + dezoom_progress * (image_width - image_crop_width),
  );
  const crop_height = Math.round(
    image_crop_height + dezoom_progress * (image_height - image_crop_height),
  );

  const left = Math.max(
    0,
    Math.min(centerX - Math.round(crop_width / 2), image_width - crop_width),
  );
  const top = Math.max(
    0,
    Math.min(centerY - Math.round(crop_height / 2), image_height - crop_height),
  );

  return { left, top, width: crop_width, height: crop_height };
}

async function buildSplash(
  image_path: string,
  step: number,
  centerX: number,
  centerY: number,
): Promise<Buffer> {
  const { left, top, width, height } = getCropForStep(step, centerX, centerY);
  return sharp(image_path)
    .extract({ left, top, width, height })
    .resize(600, 350)
    .toBuffer();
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

  const image_index = Math.floor(Math.random() * champion_info.imageCount);
  const image_path = path.join(
    __dirname,
    `../data/champion_splashart/${file_name}_${image_index}.jpg`,
  );

  const centerX =
    Math.floor(Math.random() * (image_width - image_crop_width)) +
    Math.round(image_crop_width / 2);
  const centerY =
    Math.floor(Math.random() * (image_height - image_crop_height)) +
    Math.round(image_crop_height / 2);

  return { image_path, centerX, centerY, champion_icon, champion_name };
}

function buildListEmbed(citedChampionNames: Set<string>): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(0x665fd5)
    .setTitle(":video_game: Loldle of the day")
    .setDescription("Which champion am I ?")
    .setImage("attachment://guess_splash.jpg")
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

  const { image_path, centerX, centerY, champion_name, champion_icon } =
    await getAttachments();

  let wrong_guess_count = 0;

  const initial_buffer = await buildSplash(image_path, 0, centerX, centerY);
  const champion_splash = new AttachmentBuilder(initial_buffer, {
    name: "guess_splash.jpg",
  });

  const surrender_button = new ButtonBuilder()
    .setCustomId("surrender")
    .setLabel("/ff")
    .setStyle(ButtonStyle.Danger);

  const row_surrender = new ActionRowBuilder<ButtonBuilder>().addComponents(
    surrender_button,
  );

  const citedChampionNames = new Set<string>();

  const replyMessage = await interaction.followUp({
    embeds: [buildListEmbed(citedChampionNames)],
    files: [champion_splash],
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
        const fullBuffer = await buildSplash(
          image_path,
          maximum_attempts,
          centerX,
          centerY,
        );
        const fullSplash = new AttachmentBuilder(fullBuffer, {
          name: "guess_splash.jpg",
        });

        await replyMessage.edit({
          embeds: [buildListEmbed(citedChampionNames)],
          files: [fullSplash],
          components: [],
          attachments: [],
        });

        const channel = interaction.channel;
        if (channel && "send" in channel) {
          await channel.send({
            embeds: [Embed_splash_win(champion_name)],
            files: [champion_icon],
          });
        }

        stopAll();
        return;
      }

      wrong_guess_count = Math.min(wrong_guess_count + 1, maximum_attempts);

      const newBuffer = await buildSplash(
        image_path,
        wrong_guess_count,
        centerX,
        centerY,
      );
      const newSplash = new AttachmentBuilder(newBuffer, {
        name: "guess_splash.jpg",
      });

      await replyMessage.edit({
        embeds: [buildListEmbed(citedChampionNames)],
        files: [newSplash],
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
    }
  });
}
