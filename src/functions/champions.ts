import fs from "node:fs";
import path from "node:path";
import champions_json from "../data/champions_data.json";

export type Champion = {
  name: string;
  gender: string;
  lane: string[];
  species: string[];
  resource: string;
  attackType: string[];
  releaseDate: string;
  region: string[];
  emojis: string[];
  excludedSplashes?: number[];
};

export const SPELL_SLOTS = ["Passive", "Q", "W", "E", "R"] as const;
export type SpellSlot = (typeof SPELL_SLOTS)[number];
export type QuoteEntry = { file: string; quote: string };

export const DATA_DIR = path.resolve(__dirname, "../../src/data");

export const champions = champions_json as Champion[];

export function normalize(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const FILE_ALIASES: Record<string, string[]> = {
  nunuwillump: ["nunu"],
  renataglasc: ["renata"],
  wukong: ["monkeyking"],
};

const by_key = new Map(champions.map((c) => [normalize(c.name), c]));

export function find_champion(name: string): Champion | undefined {
  return by_key.get(normalize(name));
}

function index_directory(directory: string): Map<string, string> {
  const full_path = path.join(DATA_DIR, directory);
  const index = new Map<string, string>();
  if (!fs.existsSync(full_path)) return index;
  for (const entry of fs.readdirSync(full_path, { withFileTypes: true })) {
    const name = entry.isDirectory() ? entry.name : path.parse(entry.name).name;
    index.set(normalize(name), path.join(full_path, entry.name));
  }
  return index;
}

function index_splashes(): Map<string, string[]> {
  const full_path = path.join(DATA_DIR, "champion_splashart");
  const index = new Map<string, string[]>();
  if (!fs.existsSync(full_path)) return index;
  for (const file of fs.readdirSync(full_path).sort()) {
    const match = file.match(/^(.+)_\d+\.jpg$/);
    if (!match) continue;
    const key = normalize(match[1]);
    index.set(key, [...(index.get(key) ?? []), path.join(full_path, file)]);
  }
  return index;
}

const icons = index_directory("champion_icon");
const spells = index_directory("champion_spells");
const voices = index_directory("champion_voice_en");
const splashes = index_splashes();

function file_keys(champion: Champion): string[] {
  const key = normalize(champion.name);
  return [key, ...(FILE_ALIASES[key] ?? [])];
}

export function icon_path(champion: Champion): string | undefined {
  return file_keys(champion)
    .map((key) => icons.get(key))
    .find(Boolean);
}

export function spell_path(
  champion: Champion,
  slot: SpellSlot,
): string | undefined {
  return file_keys(champion)
    .map((key) => spells.get(key + slot.toLowerCase()))
    .find(Boolean);
}

export function available_spells(champion: Champion): SpellSlot[] {
  return SPELL_SLOTS.filter((slot) => spell_path(champion, slot));
}

export function splash_files(champion: Champion): string[] {
  return (
    file_keys(champion)
      .map((key) => splashes.get(key))
      .find(Boolean) ?? []
  ).map((file) => path.basename(file));
}

export function playable_splashes(champion: Champion): string[] {
  const excluded = new Set(champion.excludedSplashes);
  return splash_files(champion).filter(
    (file) => !excluded.has(Number(file.match(/_(\d+)\./)![1])),
  );
}

export function splash_path(file: string): string {
  return path.join(DATA_DIR, "champion_splashart", file);
}

export function voice_path(champion: Champion, file: string): string {
  return path.join(voices.get(normalize(champion.name)) ?? "", file);
}

export function voice_folder(champion: Champion): string | undefined {
  return voices.get(normalize(champion.name));
}

export function has_quotes(champion: Champion): boolean {
  const folder = voice_folder(champion);
  return Boolean(folder) && fs.existsSync(path.join(folder!, "quotes.json"));
}

export function extract_spoken_text(raw_quote: string): string {
  const match = raw_quote.match(/["\u201c]([^"\u201c\u201d]+)["\u201d]/);
  return (match ? match[1] : raw_quote).replace(/["\u201c\u201d]/g, "").trim();
}

export function playable_quotes(champion: Champion): QuoteEntry[] {
  const folder = voices.get(normalize(champion.name));
  if (!folder) return [];

  let entries: QuoteEntry[];
  try {
    entries = JSON.parse(
      fs.readFileSync(path.join(folder, "quotes.json"), "utf-8"),
    );
  } catch {
    return [];
  }

  const own_names = champion.name
    .split(/\s+/)
    .map(normalize)
    .filter((word) => word.length > 2);

  return entries
    .map((entry) => ({
      file: entry.file,
      quote: extract_spoken_text(entry.quote),
    }))
    .filter(({ quote }) => {
      const words = quote.split(/\s+/);
      return (
        words.length >= 3 &&
        !words.some((word) => {
          const key = normalize(word);
          return own_names.some((own) => key === own || key === `${own}s`);
        }) &&
        !normalize(quote).includes(normalize(champion.name))
      );
    });
}
