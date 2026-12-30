import { randomInt } from "node:crypto";
import {
  available_spells,
  champions,
  playable_quotes,
  playable_splashes,
  type Champion,
} from "./champions";
import {
  load_puzzle,
  recent_champions,
  save_puzzle,
  type Mode,
  type Puzzle,
  type PuzzleDetails,
} from "../database/database";

const DAYS_WITHOUT_REPEAT = 30;

function pick<T>(items: readonly T[]): T | undefined {
  return items.length ? items[randomInt(items.length)] : undefined;
}

function draw_quote(champion: Champion): PuzzleDetails["quote"] {
  const entry = pick(playable_quotes(champion));
  return entry && { file: entry.file, text: entry.quote };
}

function draw_spell(champion: Champion): PuzzleDetails["spell"] {
  const slot = pick(available_spells(champion));
  return slot && { slot, rotation: pick([0, 90, 180, 270])! };
}

function draw_splash(champion: Champion): PuzzleDetails["splash"] {
  const file = pick(playable_splashes(champion));
  return file ? { file, x: Math.random(), y: Math.random() } : undefined;
}

function draw_details(
  champion: Champion,
  mode: Mode,
): PuzzleDetails | undefined {
  switch (mode) {
    case "classic":
      return {
        quote: draw_quote(champion),
        spell: draw_spell(champion),
        splash: draw_splash(champion),
      };
    case "quote": {
      const quote = draw_quote(champion);
      return quote && { quote };
    }
    case "ability": {
      const spell = draw_spell(champion);
      return spell && { spell };
    }
    case "splash": {
      const splash = draw_splash(champion);
      return splash && { splash };
    }
    case "emoji":
      return champion.emojis.length ? {} : undefined;
  }
}

export function get_puzzle(day: number, mode: Mode): Puzzle {
  const existing = load_puzzle(day, mode);
  if (existing) return existing;

  const recent = recent_champions(day, mode, DAYS_WITHOUT_REPEAT);
  const candidates = champions.filter((c) => !recent.has(c.name));

  while (candidates.length) {
    const [champion] = candidates.splice(randomInt(candidates.length), 1);
    const details = draw_details(champion, mode);
    if (!details) continue;
    const puzzle: Puzzle = { day, mode, champion: champion.name, details };
    save_puzzle(puzzle);
    return puzzle;
  }
  throw new Error(`No champion can be used for the ${mode} mode.`);
}
