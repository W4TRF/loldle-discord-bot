import { EmbedBuilder } from "discord.js";

export function Embed_classic_win(champion_name: string) {
  return new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle("GG WP !!")
    .setDescription(`You guessed ${champion_name} !:tada:`)
    .addFields({
      name: " ",
      value: "Congratulations for guessing it right!",
      inline: false,
    })
    .setThumbnail("attachment://champion_icon.png")
    .setFooter({ text: "Loldle - Great job!" });
}

export function Embed_splash_win(champion_name: string) {
  return new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle("GG WP !!")
    .setDescription(`You guessed ${champion_name} !:tada:`)
    .addFields({
      name: " ",
      value: "Congratulations for guessing it right!",
      inline: false,
    })
    .setThumbnail("attachment://champion_icon.png")
    .setFooter({ text: "Loldle - Great job!" });
}

export function Embed_emojis(champions_emojis: string[]) {
  return new EmbedBuilder()
    .setColor(0x665fd5)
    .setTitle(":video_game: Loldle of the day")
    .setDescription("Which champion am i ?")
    .addFields({
      name: " ",
      value: `${champions_emojis}`,
      inline: false,
    })
    .setFooter({ text: "Send the champion's name to guess." });
}

export function Embed_emojis_win(champion_name: string) {
  return new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle("GG WP !!")
    .setDescription(`You guessed ${champion_name} !:tada:`)
    .addFields({
      name: " ",
      value: "Congratulations for guessing it right!",
      inline: false,
    })
    .setThumbnail("attachment://champion_icon.png")
    .setFooter({ text: "Loldle - Great job!" });
}

export function Embed_quote() {
  return new EmbedBuilder()
    .setColor(0x665fd5)
    .setTitle(":video_game: Loldle of the day")
    .setDescription("Which champion am i ?")
    .setFooter({ text: "Send the champion's name to guess." });
}

export function Embed_quote_win(champion_name: string) {
  return new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle("GG WP !!")
    .setDescription(`You guessed ${champion_name} !:tada:`)
    .addFields({
      name: " ",
      value: "Congratulations for guessing it right!",
      inline: false,
    })
    .setThumbnail("attachment://champion_icon.png")
    .setFooter({ text: "Loldle - Great job!" });
}

export function Embed_ability() {
  return new EmbedBuilder()
    .setColor(0x665fd5)
    .setTitle(":video_game: Loldle of the day")
    .setDescription("Which champion am i ?")
    .setThumbnail("attachment://guess_spell.png")
    .setFooter({ text: "Send the champion's name to guess." });
}

export function Embed_ability_win(champion_name: string) {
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

export function Embed_ability_win_correct(
  champion_name: string,
  random_spell: string,
) {
  return new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle("GG WP !!")
    .setDescription(`You guessed ${champion_name} !:tada:`)
    .addFields({
      name: " ",
      value: `**Correct ! It was the spell ${random_spell} !**`,
      inline: false,
    })
    .setThumbnail("attachment://champion_icon.png")
    .setFooter({ text: "Loldle - Great job!" });
}

export function Embed_ability_win_wrong(
  champion_name: string,
  random_spell: string,
) {
  return new EmbedBuilder()
    .setColor(0xed4245)
    .setTitle("GG WP !!")
    .setDescription(`You guessed ${champion_name} !:tada:`)
    .addFields({
      name: " ",
      value: `**Wrong ! It was the spell ${random_spell} !**`,
      inline: false,
    })
    .setThumbnail("attachment://champion_icon.png")
    .setFooter({ text: "Loldle - Great job!" });
}
