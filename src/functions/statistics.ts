import { won_games, type Mode } from "../database/database";
import { current_day } from "./day";

export type ModeStatistics = {
  wins: number;
  average: number;
  one_shots: number;
  current_streak: number;
  max_streak: number;
};

export function mode_statistics(
  user_id: string,
  mode: Mode,
  today = current_day(),
): ModeStatistics {
  const games = won_games(user_id, mode);
  let streak = 0;
  let max_streak = 0;
  let previous_day = NaN;
  let total_tries = 0;

  for (const { day, tries } of games) {
    streak = day === previous_day + 1 ? streak + 1 : 1;
    max_streak = Math.max(max_streak, streak);
    previous_day = day;
    total_tries += tries;
  }

  return {
    wins: games.length,
    average: games.length ? total_tries / games.length : 0,
    one_shots: games.filter(({ tries }) => tries === 1).length,
    current_streak: previous_day >= today - 1 ? streak : 0,
    max_streak,
  };
}
