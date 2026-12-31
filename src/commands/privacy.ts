import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  ComponentType,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import {
  delete_player_data,
  set_private_statistics,
} from "../database/database";
import { close_board } from "../games/session";

const CONFIRM_ID = "privacy_delete";
const CANCEL_ID = "privacy_cancel";
const CONFIRM_TIME = 60_000;

export const command = new SlashCommandBuilder()
  .setName("privacy")
  .setDescription("Hide your statistics or delete your data.")
  .addSubcommand((subcommand) =>
    subcommand
      .setName("visibility")
      .setDescription("Choose who can see your statistics.")
      .addStringOption((option) =>
        option
          .setName("statistics")
          .setDescription("Private also removes you from leaderboards.")
          .setRequired(true)
          .addChoices(
            { name: "Private", value: "private" },
            { name: "Public", value: "public" },
          ),
      ),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName("delete")
      .setDescription("Delete all your games, statistics and settings."),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  if (interaction.options.getSubcommand() === "delete") {
    await ask_deletion(interaction);
    return;
  }

  const is_private =
    interaction.options.getString("statistics", true) === "private";
  set_private_statistics(interaction.user.id, is_private);
  await interaction.reply({
    content: is_private
      ? "Your statistics are now private. Only you can see them, and you no longer appear in leaderboards."
      : "Your statistics are now public. Anyone can look them up, and you can appear in leaderboards.",
    flags: MessageFlags.Ephemeral,
  });
}

async function ask_deletion(interaction: ChatInputCommandInteraction) {
  const user_id = interaction.user.id;
  await interaction.reply({
    content:
      "Delete all your games, statistics, streaks and settings on every server? This cannot be undone.",
    components: [
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(CONFIRM_ID)
          .setLabel("Delete my data")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId(CANCEL_ID)
          .setLabel("Cancel")
          .setStyle(ButtonStyle.Secondary),
      ),
    ],
    flags: MessageFlags.Ephemeral,
  });

  const message = await interaction.fetchReply();
  const click = await message
    .awaitMessageComponent({
      componentType: ComponentType.Button,
      filter: (button) => button.user.id === user_id,
      time: CONFIRM_TIME,
    })
    .catch(() => null);

  if (!click) {
    await interaction
      .editReply({
        content: "No answer, so nothing was deleted.",
        components: [],
      })
      .catch(() => null);
    return;
  }

  if (click.customId !== CONFIRM_ID) {
    await click.update({ content: "Nothing was deleted.", components: [] });
    return;
  }

  delete_player_data(user_id);
  await click.update({
    content: "Your data has been deleted.",
    components: [],
  });
  await close_board(user_id);
}
