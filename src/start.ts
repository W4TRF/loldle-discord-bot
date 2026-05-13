import 'dotenv/config';
import { Client, GatewayIntentBits } from 'discord.js';
import ability_guess from './games/ability';

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ]
});

client.once('clientReady', (c) => {
    console.log(`connecté en tant que ${c.user.tag}`);
});

client.on('messageCreate', (message) => {
    if (message.author.bot) return;

    if (message.content === '!loldle') ability_guess(message, client);
});

client.login(process.env.DISCORD_TOKEN);