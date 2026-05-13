import path from 'path';
import sharp from 'sharp';
import champions_data from '../data/champions_data.json';
import { Message, EmbedBuilder, AttachmentBuilder, TextChannel, Client } from 'discord.js';

async function getAttachments() {

    const randomIndex_champ = Math.floor(Math.random() * champions_data.length);
    const champion_info = champions_data[randomIndex_champ];
    const champion_name = champion_info.name;

    console.log(`Champion choisi : ${champion_name}`);

    const file_name = champion_name.replace(/'/g, '');

    const spells = ['E', 'Q', 'W', 'R', 'Passive'];
    const randomIndex_spell = Math.floor(Math.random() * spells.length);
    const random_spell = spells[randomIndex_spell];

    const rotate_degree = [0, 90, 180, 270];
    const randomIndex_rotate = Math.floor(Math.random() * rotate_degree.length);
    const random_rotate = rotate_degree[randomIndex_rotate];

    const champion_icon = new AttachmentBuilder(
        path.join(__dirname, `../data/champion_icon/${file_name}.png`),
        { name: 'champion_icon.png' }
    );

    const modif_spell = await sharp(
        path.join(__dirname, `../data/champion_spells/${file_name}_${random_spell}.png`)
    ).grayscale().rotate(random_rotate).toBuffer();

    const spell = new AttachmentBuilder(modif_spell, { name: 'guess_spell.png' });

    return { spell, champion_icon, champion_name };
}


function Embed_ability() {
    return new EmbedBuilder()
        .setColor(0x665FD5)
        .setTitle(':video_game: Loldle of the day')
        .setDescription('Which champion am i ?')
        .setThumbnail('attachment://guess_spell.png')
        .setFooter({ text: "Send the champion's name to guess." });
}

function Embed_ability_win(champion_name: string) {
    return new EmbedBuilder()
        .setColor(0x665FD5)
        .setTitle('GG WP !!')
        .setDescription(`You guessed ${champion_name} !:tada:`)
        .addFields(
            { name: ' ', value: 'Congratulations for guessing it right!', inline: true },)
        .setThumbnail('attachment://champion_icon.png')
        .setFooter({ text: "Loldle - Great job!" });
}


export default async function ability_guess(message: Message, client: Client<boolean>) {
    const { spell, champion_name, champion_icon } = await getAttachments();
    const embed_ability = Embed_ability();

    const embed_ability_win = Embed_ability_win(champion_name);

    const replyMessage = await message.reply({ embeds: [embed_ability], files: [spell] });

    if (!message.inGuild()) return;

    function author_id(m: Message) {
        return m.author.id === message.author.id;
    }

    const author_message = message.channel.createMessageCollector({ filter: author_id });

    let list_champ_name: string[] = [];
    let id_bot_message: string = replyMessage.id;
    const channel = message.channel as TextChannel;

    author_message.on('collect', async (m: Message) => {

        const m_champ_name: string = m.content.toLowerCase();
        const old_bot_message = await channel.messages.fetch(id_bot_message);

        if (m.content.toLowerCase() === champion_name.toLowerCase()) {
            await m.reply({ embeds: [embed_ability_win], files: [champion_icon] });
            await m.delete().catch(() => null);
            author_message.stop();
        } else {
            if (champions_data.some((champ) => champ.name.toLowerCase() === m_champ_name) && !list_champ_name.includes(m_champ_name)) {
                list_champ_name.push(m_champ_name);
            }
            const embed_list = new EmbedBuilder()
                .setColor(0x665FD5)
                .setTitle('Liste des champions cités :');

            for (let i = 0; i < list_champ_name.length; i++) {
                embed_list.addFields({ name: ' ', value: `${list_champ_name[i]}`, inline: false });
            }
            await old_bot_message.edit({
                embeds: [embed_list],
                files: [spell]
            });
            await m.delete().catch(() => null);
        }
    });
}