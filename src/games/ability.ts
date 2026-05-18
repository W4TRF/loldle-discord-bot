import path from "path";
import sharp from "sharp";
import champions_data from "../data/champions_data.json";
import {
    Message,
    EmbedBuilder,
    AttachmentBuilder,
    TextChannel,
    Client,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
} from "discord.js";

async function getAttachments() {
    const randomIndex_champ = Math.floor(Math.random() * champions_data.length);
    const champion_info = champions_data[randomIndex_champ];
    const champion_name = champion_info.name;

    console.log(`Champion choisi : ${champion_name}`);

    const file_name = champion_name.replace(/'/g, "").replace(/\s+/g, "");

    const spells = ["E", "Q", "W", "R", "Passive"];
    const randomIndex_spell = Math.floor(Math.random() * spells.length);
    const random_spell = spells[randomIndex_spell];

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

function Embed_ability() {
    return new EmbedBuilder()
        .setColor(0x665fd5)
        .setTitle(":video_game: Loldle of the day")
        .setDescription("Which champion am i ?")
        .setThumbnail("attachment://guess_spell.png")
        .setFooter({ text: "Send the champion's name to guess." });
}

function Embed_ability_win(champion_name: string) {
    return new EmbedBuilder()
        .setColor(0x665fd5)
        .setTitle("GG WP !!")
        .setDescription(`You guessed ${champion_name} !:tada:`)
        .addFields(
            {
                name: " ",
                value: "Congratulations for guessing it right!",
                inline: false,
            },
            {
                name: " ",
                value: "**Bonus question**: Which spell is it?",
                inline: false,
            },
        )
        .setThumbnail("attachment://champion_icon.png")
        .setFooter({ text: "Loldle - Great job!" });
}

function Embed_ability_win_correct(
    champion_name: string,
    random_spell: string,
) {
    return new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle("GG WP !!")
        .setDescription(`You guessed ${champion_name} !:tada:`)
        .addFields(
            {
                name: " ",
                value: "Congratulations for guessing it right!",
                inline: false,
            },
            {
                name: " ",
                value: `**Correct ! It was the spell ${random_spell} !**`,
                inline: false,
            },
        )
        .setThumbnail("attachment://champion_icon.png")
        .setFooter({ text: "Loldle - Great job!" });
}

function Embed_ability_win_wrong(champion_name: string, random_spell: string) {
    return new EmbedBuilder()
        .setColor(0xed4245)
        .setTitle("GG WP !!")
        .setDescription(`You guessed ${champion_name} !:tada:`)
        .addFields(
            {
                name: " ",
                value: "Congratulations for guessing it right!",
                inline: false,
            },
            {
                name: " ",
                value: `**Wrong ! It was the spell ${random_spell} !**`,
                inline: false,
            },
        )
        .setThumbnail("attachment://champion_icon.png")
        .setFooter({ text: "Loldle - Great job!" });
}

export default async function ability_guess(
    message: Message,
    client: Client<boolean>,
) {
    const { spell, champion_name, champion_icon, random_spell } =
        await getAttachments();
    const embed_ability = Embed_ability();

    const embed_ability_win = Embed_ability_win(champion_name);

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

    const replyMessage = await message.reply({
        embeds: [embed_ability],
        files: [spell],
        components: [row_surrender],
    });

    if (!message.inGuild()) return;

    function author_id(m: Message) {
        return m.author.id === message.author.id;
    }

    const author_message = message.channel.createMessageCollector({
        filter: author_id,
    });

    const button_collector = replyMessage.createMessageComponentCollector({
        filter: (i) =>
            i.customId === "surrender" && i.user.id === message.author.id,
    });

    button_collector.on("collect", async (i) => {
        await i.deferUpdate();

        if (i.customId === "surrender") {
            await replyMessage.edit({ components: [] });
            author_message.stop();
            button_collector.stop();
            return;
        }

        button_collector.stop();
    });

    let list_champ_name: string[] = [];
    let id_bot_message: string = replyMessage.id;
    const channel = message.channel as TextChannel;

    author_message.on("collect", async (m: Message) => {
        const m_champ_name: string = m.content.toLowerCase();
        const old_bot_message = await channel.messages.fetch(id_bot_message);

        if (m.content.toLowerCase() === champion_name.toLowerCase()) {
            const win_message = await m.reply({
                embeds: [embed_ability_win],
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
                    ].includes(i.customId) && i.user.id === message.author.id,
            });

            spell_collector.on("collect", async (i) => {
                await i.deferUpdate();

                if (i.customId === "surrender") {
                    await win_message.edit({ components: [] });
                    spell_collector.stop();
                    return;
                }

                const correct_spell = `spell_${random_spell}`;

                if (i.customId === correct_spell) {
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
                for (let i = 0; i < list_champ_name.length; i++) {
                    embed_list.addFields({
                        name: " ",
                        value: `- ${list_champ_name[i]}`,
                        inline: false,
                    });
                }
                await old_bot_message.edit({
                    embeds: [embed_list],
                    files: [spell],
                });
            }
            await m.delete().catch(() => null);
        }
    });
}