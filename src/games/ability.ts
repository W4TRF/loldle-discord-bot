import path from 'path';
import sharp from 'sharp';
import champions_data from '../data/champions_data.json';
import { Message, EmbedBuilder, AttachmentBuilder } from 'discord.js';

async function getAttachments() {

    const randomIndex_champ = Math.floor(Math.random() * champions_data.length);
    const champion_info = champions_data[randomIndex_champ];
    const champion_name = champion_info.name;

    const spells = ['E', 'Q', 'W', 'R', 'Passive'];
    const randomIndex_spell = Math.floor(Math.random() * spells.length);
    const random_spell = spells[randomIndex_spell];

    const rotate_degree = [0, 90, 180, 270];
    const randomIndex_rotate = Math.floor(Math.random() * rotate_degree.length);
    const random_rotate = rotate_degree[randomIndex_rotate];

    const champion_icon = new AttachmentBuilder(
        path.join(__dirname, `../data/champion_icon/${champion_name}.png`),
        { name: 'champion_icon.png' }
    );

    const modif_spell = await sharp(
        path.join(__dirname, `../data/champion_spells/${champion_name}_${random_spell}.png`)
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

export default async function ability_guess(message: Message) {
    const { spell } = await getAttachments();
    const embed_ability = Embed_ability();
    message.reply({ embeds: [embed_ability], files: [spell] });
}

/*export default async function ability_guess(message: Message) {
    const { champion_name, champion_icon } = await getAttachments();
    const embed_ability = Embed_ability_win(champion_name);
    message.reply({ embeds: [embed_ability], files: [champion_icon] });
}*/