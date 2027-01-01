# LoLdle Bot

A Discord bot that brings a daily League of Legends guessing game to your server, inspired by [LoLdle](https://loldle.net).

[Add the bot to your server](https://discord.com/oauth2/authorize?client_id=1326612846787694633) / [Website](https://loldlebot.com)

## Demo

<img src="assets/demo.gif" alt="A Classic game played in Discord" width="560">

## Features

- Five daily modes: Classic, Quote, Ability, Emoji and Splash
- Same puzzles for everyone, renewed every day at midnight (UTC+2)
- Private games: only you can see your guesses
- Clues that unlock as you play
- Statistics, streaks and a leaderboard for each server

## Commands

| Command                      | Description                            |
| ---------------------------- | -------------------------------------- |
| `/loldle [mode]`             | Play today's puzzles                   |
| `/guess <champion>`          | Submit a guess                         |
| `/surrender`                 | Give up and reveal the champion        |
| `/player_statistic [player]` | Show a player's statistics             |
| `/leaderboard`               | Show the top players of the server     |
| `/privacy visibility`        | Make your statistics private or public |
| `/privacy delete`            | Delete all your data                   |
| `/help`                      | Open the help menu                     |

## Getting started

Requires [Node.js](https://nodejs.org) 22 or later and a [Discord application](https://discord.com/developers/applications).

```bash
git clone --depth 1 https://github.com/W4TRF/loldle-discord-bot.git
cd loldle-discord-bot
npm install
```

Create a `.env` file at the root of the project:

```env
TOKEN=your_bot_token
APPLICATION_ID=your_application_id
```

To test on a single server, also set `ENVIRONMENT=dev` and `GUILD_ID` to the ID of that server.

Then build and start the bot:

```bash
npm run build
npm start
```

For development, `npm run dev` restarts the bot when the code changes.

Game images and voice lines are not included in this repository. Without them, only the Classic and Emoji modes are playable.

## Credits

- Images: Riot Games

LoLdle Bot is a fan-made project. It is not affiliated with or endorsed by LoLdle or Riot Games.

## License

The source code is released under the [MIT License](LICENSE).
