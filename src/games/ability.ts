import path from "path";
import sharp from "sharp";
import champions_data from "../data/champions_data.json";
import { execute as emojis_execute } from "./emojis";
import {
  EmbedBuilder,
  AttachmentBuilder,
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
import { startGuessCollector } from "../functions/guess_collector";
import {
  register_active_game,
  unregister_active_game,
} from "../functions/active_game_registry";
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

  const spells = ["E", "Q", "W", "R", "Passive"] as const;
  const random_spell = spells[Math.floor(Math.random() * spells.length)];
  console.log(`Spell : ${random_spell}`);

  const rotate_degree = [0, 90, 180, 270] as const;
  const random_rotate =
    rotate_degree[Math.floor(Math.random() * rotate_degree.length)];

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

  const spell_button_Passive = new ButtonBuilder()
    .setCustomId("spell_Passive")
    .setLabel("Passive")
    .setStyle(ButtonStyle.Primary);

  const spell_button_Q = new ButtonBuilder()
    .setCustomId("spell_Q")
    .setLabel("Q")
    .setStyle(ButtonStyle.Primary);

  const spell_button_W = new ButtonBuilder()
    .setCustomId("spell_W")
    .setLabel("W")
    .setStyle(ButtonStyle.Primary);

  const spell_button_E = new ButtonBuilder()
    .setCustomId("spell_E")
    .setLabel("E")
    .setStyle(ButtonStyle.Primary);

  const spell_button_R = new ButtonBuilder()
    .setCustomId("spell_R")
    .setLabel("R")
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

  const citedChampionNames = new Set<string>();

  function buildListEmbed(): EmbedBuilder {
    const embed = new EmbedBuilder()
      .setColor(0x665fd5)
      .setTitle(":video_game: Loldle of the day")
      .setDescription("Which champion am I ?")
      .setThumbnail("attachment://guess_spell.png")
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

  let spell_phase_active = false;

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

      if (input !== champion_name.toLowerCase()) {
        await replyMessage.edit({
          embeds: [buildListEmbed()],
          files: [spell],
          attachments: [],
        });
        return;
      }

      await replyMessage.edit({
        embeds: [buildListEmbed()],
        files: [spell],
        attachments: [],
      });

      spell_phase_active = true;

      const win_message = await interaction.followUp({
        embeds: [Embed_ability_win(champion_name)],
        files: [champion_icon],
        components: [row_spells, row_surrender],
      });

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

      function stop_spell_phase(): void {
        spell_phase_active = false;
        spell_collector.stop();
        unregister_active_game(interaction.user.id, interaction.channelId);
        unregister_stop_callback(interaction.user.id, interaction.channelId);
      }

      register_active_game(interaction.user.id, interaction.channelId);
      register_stop_callback(
        interaction.user.id,
        interaction.channelId,
        async () => {
          try {
            await win_message.edit({ components: [] });
          } finally {
            stop_spell_phase();
          }
          await emojis_execute(interaction);
        },
      );

      stopAll();

      spell_collector.on("collect", async (i) => {
        await i.deferUpdate();

        if (i.customId === "surrender") {
          try {
            await win_message.edit({ components: [] });
          } finally {
            stop_spell_phase();
          }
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

        stop_spell_phase();
        await emojis_execute(interaction);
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
      if (spell_phase_active) return;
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
      await emojis_execute(interaction);
    }
  });
}
