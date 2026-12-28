import type { Champion } from "./champions";

export type CellStatus = "correct" | "partial" | "wrong";
export type ClueName = "quote" | "ability" | "splash";

export const CLUE_THRESHOLDS: Record<ClueName, number> = {
  quote: 6,
  ability: 12,
  splash: 18,
};

export function release_year(champion: Champion): number {
  return Number(champion.releaseDate.slice(0, 4));
}

function compare_lists(guess: string[], answer: string[]): CellStatus {
  const g = guess.map((value) => value.toLowerCase());
  const a = answer.map((value) => value.toLowerCase());
  const common = g.filter((value) => a.includes(value)).length;
  if (common === g.length && common === a.length) return "correct";
  return common > 0 ? "partial" : "wrong";
}

function compare_values(guess: string | number, answer: string | number) {
  return guess === answer ? "correct" : "wrong";
}

export function compare_champions(
  guess: Champion,
  answer: Champion,
): { results: CellStatus[]; values: string[] } {
  const guess_year = release_year(guess);
  const answer_year = release_year(answer);
  const arrow =
    guess_year === answer_year ? "" : guess_year > answer_year ? " ↓" : " ↑";

  return {
    results: [
      compare_values(guess.gender, answer.gender),
      compare_lists(guess.lane, answer.lane),
      compare_lists(guess.species, answer.species),
      compare_values(guess.resource, answer.resource),
      compare_lists(guess.attackType, answer.attackType),
      compare_lists(guess.region, answer.region),
      compare_values(guess_year, answer_year),
    ],
    values: [
      guess.gender,
      guess.lane.join(", "),
      guess.species.join(", "),
      guess.resource,
      guess.attackType.join(", "),
      guess.region.join(", "),
      `${guess_year}${arrow}`,
    ],
  };
}
