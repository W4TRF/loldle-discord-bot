import type { AttachmentBuilder, EmbedBuilder } from "discord.js";
import type { Champion } from "../functions/champions";
import type { Player, Progress, Puzzle } from "../database/database";

export type GameState = {
  puzzle: Puzzle;
  champion: Champion;
  progress: Progress;
  player: Player;
  number: number;
};

export type GameView = {
  embeds: EmbedBuilder[];
  files: AttachmentBuilder[];
};

export function is_over({ progress }: GameState): boolean {
  return progress.status !== "playing";
}

export function wrong_guesses({ progress }: GameState): number {
  return progress.guesses.length - (progress.status === "won" ? 1 : 0);
}
