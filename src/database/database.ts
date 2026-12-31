import path from "node:path";
import Database from "better-sqlite3";
import type { SpellSlot } from "../functions/champions";
import type { ClueName } from "../functions/rules";

export const MODES = [
  "classic",
  "quote",
  "ability",
  "emoji",
  "splash",
] as const;
export type Mode = (typeof MODES)[number];
export type Status = "playing" | "won" | "surrendered";

export type PuzzleDetails = {
  quote?: { file: string; text: string };
  spell?: { slot: SpellSlot; rotation: number };
  splash?: { file: string; x: number; y: number };
};

export type Puzzle = {
  day: number;
  mode: Mode;
  champion: string;
  details: PuzzleDetails;
};

export type Progress = {
  day: number;
  mode: Mode;
  user_id: string;
  guesses: string[];
  status: Status;
  clues: ClueName[];
  bonus: SpellSlot | null;
};

export type Player = {
  user_id: string;
  active_day: number | null;
  active_mode: Mode | null;
  gray_filter: boolean;
  random_rotation: boolean;
};

export const database_path =
  process.env.LOLDLE_DB ||
  path.resolve(__dirname, "../../src/database/loldle.sqlite");

const db = new Database(database_path);

db.exec(`
  CREATE TABLE IF NOT EXISTS puzzle (
    day INTEGER NOT NULL,
    mode TEXT NOT NULL,
    champion TEXT NOT NULL,
    details TEXT NOT NULL,
    PRIMARY KEY (day, mode)
  );
  CREATE TABLE IF NOT EXISTS progress (
    day INTEGER NOT NULL,
    mode TEXT NOT NULL,
    user_id TEXT NOT NULL,
    guesses TEXT NOT NULL,
    status TEXT NOT NULL,
    clues TEXT NOT NULL DEFAULT '[]',
    bonus TEXT,
    PRIMARY KEY (user_id, day, mode)
  );
  CREATE INDEX IF NOT EXISTS progress_by_puzzle ON progress (day, mode, status);
  CREATE TABLE IF NOT EXISTS player (
    user_id TEXT PRIMARY KEY,
    active_day INTEGER,
    active_mode TEXT,
    gray_filter INTEGER NOT NULL DEFAULT 1,
    random_rotation INTEGER NOT NULL DEFAULT 1,
    private_statistics INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS guild_player (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    PRIMARY KEY (guild_id, user_id)
  );
`);

type Row = Record<string, any>;

const progress_columns = db.pragma("table_info(progress)") as Row[];
if (!progress_columns.some((column) => column.name === "clues")) {
  db.exec("ALTER TABLE progress ADD COLUMN clues TEXT NOT NULL DEFAULT '[]'");
}

const player_columns = db.pragma("table_info(player)") as Row[];
if (!player_columns.some((column) => column.name === "private_statistics")) {
  db.exec(
    "ALTER TABLE player ADD COLUMN private_statistics INTEGER NOT NULL DEFAULT 0",
  );
}

export async function copy_database(destination: string): Promise<void> {
  await db.backup(destination);
}

export function load_puzzle(day: number, mode: Mode): Puzzle | undefined {
  const row = db
    .prepare("SELECT * FROM puzzle WHERE day = ? AND mode = ?")
    .get(day, mode) as Row | undefined;
  return row && ({ ...row, details: JSON.parse(row.details) } as Puzzle);
}

export function save_puzzle(puzzle: Puzzle): void {
  db.prepare("INSERT INTO puzzle VALUES (?, ?, ?, ?)").run(
    puzzle.day,
    puzzle.mode,
    puzzle.champion,
    JSON.stringify(puzzle.details),
  );
}

export function recent_champions(
  day: number,
  mode: Mode,
  days: number,
): Set<string> {
  const rows = db
    .prepare(
      `SELECT champion FROM puzzle
       WHERE (mode = ? AND day >= ? AND day < ?) OR day = ?`,
    )
    .all(mode, day - days, day, day) as Row[];
  return new Set(rows.map((row) => row.champion));
}

export function puzzle_number(day: number): number {
  const row = db.prepare("SELECT MIN(day) AS first FROM puzzle").get() as Row;
  return day - (row.first ?? day) + 1;
}

export function load_progress(
  user_id: string,
  day: number,
  mode: Mode,
): Progress {
  const row = db
    .prepare(
      "SELECT * FROM progress WHERE user_id = ? AND day = ? AND mode = ?",
    )
    .get(user_id, day, mode) as Row | undefined;
  if (!row) {
    return {
      day,
      mode,
      user_id,
      guesses: [],
      status: "playing",
      clues: [],
      bonus: null,
    };
  }
  return {
    ...row,
    guesses: JSON.parse(row.guesses),
    clues: JSON.parse(row.clues),
  } as Progress;
}

export function save_progress(progress: Progress): void {
  db.prepare(
    `INSERT OR REPLACE INTO progress
       (day, mode, user_id, guesses, status, clues, bonus)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    progress.day,
    progress.mode,
    progress.user_id,
    JSON.stringify(progress.guesses),
    progress.status,
    JSON.stringify(progress.clues),
    progress.bonus,
  );
}

export function count_winners(day: number, mode: Mode): number {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS total FROM progress
       WHERE day = ? AND mode = ? AND status = 'won'`,
    )
    .get(day, mode) as Row;
  return row.total;
}

export function load_player(user_id: string): Player {
  const row = db
    .prepare(
      `SELECT user_id, active_day, active_mode, gray_filter, random_rotation
       FROM player WHERE user_id = ?`,
    )
    .get(user_id) as Row | undefined;
  if (!row) {
    return {
      user_id,
      active_day: null,
      active_mode: null,
      gray_filter: true,
      random_rotation: true,
    };
  }
  return {
    ...row,
    gray_filter: Boolean(row.gray_filter),
    random_rotation: Boolean(row.random_rotation),
  } as Player;
}

export function save_player(player: Player): void {
  db.prepare(
    `INSERT INTO player
       (user_id, active_day, active_mode, gray_filter, random_rotation)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET
       active_day = excluded.active_day,
       active_mode = excluded.active_mode,
       gray_filter = excluded.gray_filter,
       random_rotation = excluded.random_rotation`,
  ).run(
    player.user_id,
    player.active_day,
    player.active_mode,
    Number(player.gray_filter),
    Number(player.random_rotation),
  );
}

export function set_private_statistics(
  user_id: string,
  is_private: boolean,
): void {
  db.prepare(
    `INSERT INTO player (user_id, private_statistics) VALUES (?, ?)
     ON CONFLICT (user_id)
     DO UPDATE SET private_statistics = excluded.private_statistics`,
  ).run(user_id, Number(is_private));
}

export function has_private_statistics(user_id: string): boolean {
  const row = db
    .prepare("SELECT private_statistics FROM player WHERE user_id = ?")
    .get(user_id) as Row | undefined;
  return Boolean(row?.private_statistics);
}

export const delete_player_data = db.transaction((user_id: string): void => {
  for (const table of ["progress", "guild_player", "player"]) {
    db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).run(user_id);
  }
});

export function remember_guild(guild_id: string, user_id: string): void {
  db.prepare("INSERT OR IGNORE INTO guild_player VALUES (?, ?)").run(
    guild_id,
    user_id,
  );
}

export function won_games(
  user_id: string,
  mode: Mode,
): { day: number; tries: number }[] {
  return db
    .prepare(
      `SELECT day, json_array_length(guesses) AS tries FROM progress
       WHERE user_id = ? AND mode = ? AND status = 'won' ORDER BY day`,
    )
    .all(user_id, mode) as { day: number; tries: number }[];
}

export type RankedPlayer = { user_id: string; wins: number; average: number };

export function guild_ranking(guild_id: string, limit: number): RankedPlayer[] {
  return db
    .prepare(
      `SELECT user_id, COUNT(*) AS wins,
         AVG(json_array_length(guesses)) AS average
       FROM progress JOIN guild_player USING (user_id)
       WHERE guild_id = ? AND status = 'won'
         AND user_id NOT IN (
           SELECT user_id FROM player WHERE private_statistics = 1
         )
       GROUP BY user_id ORDER BY wins DESC, average ASC LIMIT ?`,
    )
    .all(guild_id, limit) as RankedPlayer[];
}
