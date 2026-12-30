import "dotenv/config";

import { GatewayIntentBits } from "discord.js";
import Bot from "./Bot";

const bot = new Bot({
  intents: [GatewayIntentBits.Guilds],
});

bot.start();
