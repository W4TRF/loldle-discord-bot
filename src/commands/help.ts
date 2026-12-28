import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  ComponentType,
  Message,
} from "discord.js";

const SUPPORT_URL = "https://loldlebot.com/support";
const WEBSITE_URL = "https://loldlebot.com";

type HelpPage = "home" | "commands" | "how_to_play" | "statistics" | "support";

const pageOrder: HelpPage[] = [
  "home",
  "commands",
  "how_to_play",
  "statistics",
  "support",
];

const pageLabels: Record<HelpPage, string> = {
  home: "Home",
  commands: "Commands",
  how_to_play: "How to Play",
  statistics: "Statistics",
  support: "Support",
};

function buildNavRow(activePage: HelpPage) {
  const navButtons = pageOrder.map((page) =>
    new ButtonBuilder()
      .setCustomId(`help_${page}`)
      .setLabel(pageLabels[page])
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === activePage),
  );

  return new ActionRowBuilder<ButtonBuilder>().addComponents(navButtons);
}

function buildSupportRow() {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel("Support")
      .setStyle(ButtonStyle.Link)
      .setURL(SUPPORT_URL),
    new ButtonBuilder()
      .setLabel("Website")
      .setStyle(ButtonStyle.Link)
      .setURL(WEBSITE_URL),
  );
}

function buildEmbed(page: HelpPage, avatarUrl?: string) {
  const builder = new EmbedBuilder()
    .setColor(0x5865f2)
    .setThumbnail(avatarUrl || "");

  switch (page) {
    case "home":
      return builder
        .setTitle("LoLdle Bot")
        .setDescription(
          "Champion guessing in Discord. Navigate the sections below for commands, gameplay, stats, and support.",
        )
        .setFooter({ text: "Page 1 of 5" });

    case "commands":
      return builder
        .setTitle("Commands")
        .setDescription("Gameplay commands for running and guessing rounds.")
        .addFields({
          name: "Gameplay",
          value:
            "/loldle • Play today's champions, all modes in a row or one of your choice\n" +
            "/guess • Submit a champion guess\n" +
            "/surrender • Give up the current mode and reveal its champion",
          inline: false,
        })
        .setFooter({ text: "Page 2 of 5" });

    case "how_to_play":
      return builder
        .setTitle("How to Play")
        .setDescription(
          "Every player gets the same champions, and they change every day. Only you can see your guesses.",
        )
        .addFields(
          {
            name: "1. Begin",
            value:
              "Use /loldle. Classic, Quote, Ability, Emoji and Splash follow each other.",
            inline: true,
          },
          {
            name: "2. Guess",
            value:
              "Use /guess and pick a name in the list. In Classic, clues unlock after 6, 12 and 18 tries. In Quote, the voice line unlocks after 6 wrong guesses.",
            inline: true,
          },
          {
            name: "3. Skip",
            value: "Use /surrender to see the answer. It ends your streak.",
            inline: true,
          },
        )
        .setFooter({ text: "Page 3 of 5" });

    case "statistics":
      return builder
        .setTitle("Statistics")
        .setDescription("View server and player stats with a few commands.")
        .addFields(
          {
            name: "/leaderboard",
            value: "See the top players in this server.",
            inline: true,
          },
          {
            name: "/player_statistic",
            value: "Check an individual player's record.",
            inline: true,
          },
        )
        .setFooter({ text: "Page 4 of 5" });

    case "support":
      return builder
        .setTitle("Support")
        .setDescription("Use the buttons below for support and website access.")
        .addFields({
          name: "Credits",
          value:
            "Pictures: Riot Games. Quotes: [League of Legends Wiki](https://wiki.leagueoflegends.com), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).",
        })
        .setFooter({ text: "Page 5 of 5" });

    default:
      return builder.setTitle("LoLdle Bot").setFooter({ text: "Page 1 of 5" });
  }
}

export const command = new SlashCommandBuilder()
  .setName("help")
  .setDescription("Open the interactive help menu.");

export async function execute(interaction: ChatInputCommandInteraction) {
  const botAvatar = interaction.client.user?.displayAvatarURL({ size: 128 });

  const activePage: HelpPage = "home";
  const embed = buildEmbed(activePage, botAvatar);
  const navRow = buildNavRow(activePage);
  const supportRow = buildSupportRow();

  await interaction.reply({
    embeds: [embed],
    components: [navRow],
    flags: MessageFlags.Ephemeral,
  });

  const reply = (await interaction.fetchReply()) as Message<boolean>;

  const collector = reply.createMessageComponentCollector({
    filter: (buttonInteraction) =>
      buttonInteraction.isButton() &&
      buttonInteraction.user.id === interaction.user.id &&
      buttonInteraction.customId.startsWith("help_"),
    componentType: ComponentType.Button,
    time: 120000,
  });

  collector.on("collect", async (buttonInteraction) => {
    const nextPage = buttonInteraction.customId.replace(
      "help_",
      "",
    ) as HelpPage;
    const nextEmbed = buildEmbed(nextPage, botAvatar);
    const nextNavRow = buildNavRow(nextPage);
    const nextComponents = [nextNavRow];

    if (nextPage === "support") {
      nextComponents.push(supportRow);
    }

    await buttonInteraction.update({
      embeds: [nextEmbed],
      components: nextComponents,
    });
  });

  collector.on("end", async () => {
    const disabledNav = pageOrder.map((page) =>
      new ButtonBuilder()
        .setCustomId(`help_${page}`)
        .setLabel(pageLabels[page])
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true),
    );

    try {
      await interaction.editReply({
        components: [
          new ActionRowBuilder<ButtonBuilder>().addComponents(disabledNav),
        ],
      });
    } catch {}
  });
}
