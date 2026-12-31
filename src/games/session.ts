import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
} from "discord.js";
import {
  MODES,
  count_winners,
  load_player,
  load_progress,
  load_puzzle,
  puzzle_number,
  remember_guild,
  save_player,
  save_progress,
  type Mode,
} from "../database/database";
import {
  SPELL_SLOTS,
  find_champion,
  icon_path,
  type SpellSlot,
} from "../functions/champions";
import { get_puzzle } from "../functions/daily";
import { current_day, next_reset } from "../functions/day";
import {
  Embed_summary,
  Embed_surrender,
  Embed_win,
  MODE_LABELS,
  add_ability_bonus,
} from "../functions/embeds";
import { CLUE_THRESHOLDS, type ClueName } from "../functions/rules";
import { share_text } from "../functions/share";
import { render as render_ability } from "./ability";
import { render as render_classic } from "./classic";
import { render as render_emoji } from "./emojis";
import { render as render_quote } from "./quote";
import { render as render_splash } from "./splash";
import { is_over, type GameState, type GameView } from "./types";

const RENDERERS: Record<Mode, (state: GameState) => Promise<GameView>> = {
  classic: render_classic,
  quote: render_quote,
  ability: render_ability,
  emoji: render_emoji,
  splash: render_splash,
};

export const BUTTON_PREFIX = "loldle";

export function load_state(
  user_id: string,
  day: number,
  mode: Mode,
): GameState {
  const puzzle = get_puzzle(day, mode);
  const champion = find_champion(puzzle.champion);
  if (!champion) throw new Error(`Unknown champion: ${puzzle.champion}`);
  return {
    puzzle,
    champion,
    progress: load_progress(user_id, day, mode),
    player: load_player(user_id),
    number: puzzle_number(day),
  };
}

export function next_mode(user_id: string, day: number): Mode | undefined {
  return MODES.find(
    (mode) => load_progress(user_id, day, mode).status === "playing",
  );
}

export function active_state(
  user_id: string,
  day: number,
): GameState | undefined {
  const { active_day, active_mode } = load_player(user_id);
  if (active_day !== day || !active_mode) return undefined;
  const state = load_state(user_id, day, active_mode);
  return is_over(state) ? undefined : state;
}

export type GuessOutcome = "accepted" | "unknown" | "duplicate";

export function submit_guess(state: GameState, input: string): GuessOutcome {
  const guess = find_champion(input);
  if (!guess) return "unknown";
  const { progress } = state;
  if (progress.guesses.includes(guess.name)) return "duplicate";

  progress.guesses.push(guess.name);
  if (guess.name === state.champion.name) progress.status = "won";
  save_progress(progress);
  return "accepted";
}

export function surrender(state: GameState): void {
  if (is_over(state)) return;
  state.progress.status = "surrendered";
  save_progress(state.progress);
}

export function clue_unlocked(state: GameState, clue: ClueName): boolean {
  return (
    is_over(state) || state.progress.guesses.length >= CLUE_THRESHOLDS[clue]
  );
}

function has_clue({ puzzle }: GameState, clue: ClueName): boolean {
  const { quote, spell, splash } = puzzle.details;
  return Boolean({ quote, ability: spell, splash }[clue]);
}

export function open_clue(state: GameState, clue: ClueName): void {
  if (!clue_unlocked(state, clue) || !has_clue(state, clue)) return;
  if (state.progress.clues.includes(clue)) return;
  state.progress.clues.push(clue);
  save_progress(state.progress);
}

export function answer_bonus(state: GameState, choice: SpellSlot): void {
  const { progress } = state;
  if (progress.mode !== "ability" || progress.status !== "won") return;
  if (progress.bonus) return;
  progress.bonus = choice;
  save_progress(progress);
}

function build_components(state: GameState) {
  const { progress, player, puzzle } = state;
  const { mode, day } = puzzle;
  const over = is_over(state);
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];

  const button = (action: string, label: string, style = ButtonStyle.Primary) =>
    new ButtonBuilder()
      .setCustomId(`${BUTTON_PREFIX}:${action}:${mode}:${day}`)
      .setLabel(label)
      .setStyle(style);
  const add_row = (...buttons: ButtonBuilder[]) =>
    rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(buttons));

  if (mode === "classic" && progress.guesses.length > 0) {
    add_row(
      ...(["quote", "ability", "splash"] as const).map((clue) => {
        const remaining = CLUE_THRESHOLDS[clue] - progress.guesses.length;
        const name = `${MODE_LABELS[clue]} clue`;
        const unlocked = clue_unlocked(state, clue);
        let label = name;
        if (!has_clue(state, clue)) label = `${name} unavailable`;
        else if (!unlocked)
          label = `${name} in ${remaining} ${remaining === 1 ? "try" : "tries"}`;
        return button(`clue-${clue}`, label).setDisabled(
          !unlocked || !has_clue(state, clue) || progress.clues.includes(clue),
        );
      }),
    );
  }

  if (mode === "ability" && !over) {
    const on_off = (value: boolean) => (value ? "ON" : "OFF");
    add_row(
      button(
        "gray",
        `Gray filter: ${on_off(player.gray_filter)}`,
        ButtonStyle.Secondary,
      ),
      button(
        "rotation",
        `Random rotation: ${on_off(player.random_rotation)}`,
        ButtonStyle.Secondary,
      ),
    );
  }

  if (mode === "ability" && progress.status === "won" && !progress.bonus) {
    add_row(...SPELL_SLOTS.map((slot) => button(`bonus-${slot}`, slot)));
  }

  if (!over) {
    add_row(button("surrender", "/ff", ButtonStyle.Danger));
  } else {
    const buttons: ButtonBuilder[] = [];
    const next = next_mode(progress.user_id, day);
    if (next) {
      buttons.push(
        button("next", `Next: ${MODE_LABELS[next]}`, ButtonStyle.Success),
      );
    }
    if (progress.status === "won") {
      buttons.push(button("share", "Share", ButtonStyle.Secondary));
    }
    if (buttons.length) add_row(...buttons);
  }
  return rows;
}

export async function build_message(state: GameState) {
  const { puzzle, champion, progress } = state;
  const { day, mode } = puzzle;
  const view = await RENDERERS[mode](state);

  if (is_over(state)) {
    const result =
      progress.status === "won"
        ? Embed_win(
            champion.name,
            progress.guesses.length,
            count_winners(day, mode),
          )
        : Embed_surrender(champion.name);
    if (mode === "ability" && progress.status === "won") {
      add_ability_bonus(result, puzzle.details.spell!.slot, progress.bonus);
    }
    if (!next_mode(progress.user_id, day)) {
      result.addFields({
        name: "All done for today!",
        value: `New champions <t:${next_reset(day)}:R>.`,
      });
    }
    view.embeds.push(result);

    const icon = icon_path(champion);
    if (icon) {
      view.files.push(
        new AttachmentBuilder(icon, { name: "champion_icon.png" }),
      );
    }
  } else if (progress.guesses.length === 0) {
    const yesterday = load_puzzle(day - 1, mode);
    if (yesterday) {
      view.embeds[0].addFields({
        name: "Yesterday's champion",
        value: `#${puzzle_number(day - 1)} ${yesterday.champion}`,
      });
    }
  }

  return {
    ...view,
    components: build_components(state),
    attachments: [],
  };
}

type GameInteraction = ChatInputCommandInteraction | ButtonInteraction;

const last_boards = new Map<string, GameInteraction>();

async function show(interaction: GameInteraction, state: GameState) {
  const user_id = interaction.user.id;
  await interaction.editReply(await build_message(state));

  const previous = last_boards.get(user_id);
  last_boards.set(user_id, interaction);
  if (previous && previous !== interaction && !interaction.isButton()) {
    await previous.deleteReply().catch(() => null);
  }
}

export async function close_board(user_id: string): Promise<void> {
  const board = last_boards.get(user_id);
  last_boards.delete(user_id);
  await board?.deleteReply().catch(() => null);
}

function activate(interaction: GameInteraction, day: number, mode: Mode) {
  const user_id = interaction.user.id;
  if (interaction.guildId) remember_guild(interaction.guildId, user_id);
  save_player({
    ...load_player(user_id),
    active_day: day,
    active_mode: mode,
  });
}

function build_summary(user_id: string, day: number) {
  const lines = MODES.map((mode) => {
    const { status, guesses } = load_progress(user_id, day, mode);
    const tries = `${guesses.length} ${guesses.length === 1 ? "try" : "tries"}`;
    return `**${MODE_LABELS[mode]}** — ${status === "won" ? `✅ ${tries}` : "🏳️ surrendered"}`;
  });
  return Embed_summary(
    puzzle_number(day),
    `${lines.join("\n")}\n\nNew champions <t:${next_reset(day)}:R>.`,
  );
}

export async function start_game(
  interaction: ChatInputCommandInteraction,
  requested_mode: Mode | null,
): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const day = current_day();
  const mode = requested_mode ?? next_mode(interaction.user.id, day);
  if (!mode) {
    await interaction.editReply({
      embeds: [build_summary(interaction.user.id, day)],
    });
    return;
  }
  activate(interaction, day, mode);
  await show(interaction, load_state(interaction.user.id, day, mode));
}

const NO_GAME = "No active game. Use `/loldle` to start one!";

export async function guess(
  interaction: ChatInputCommandInteraction,
  champion_name: string,
): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const state = active_state(interaction.user.id, current_day());
  if (!state) {
    await interaction.editReply(NO_GAME);
    return;
  }

  const outcome = submit_guess(state, champion_name);
  if (outcome !== "accepted") {
    await interaction.editReply(
      outcome === "unknown"
        ? "I don't know this champion. Pick one from the list."
        : "You already tried this champion.",
    );
    return;
  }
  await show(interaction, state);
}

export async function surrender_active(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const state = active_state(interaction.user.id, current_day());
  if (!state) {
    await interaction.editReply(NO_GAME);
    return;
  }
  surrender(state);
  await show(interaction, state);
}

export async function on_button(interaction: ButtonInteraction): Promise<void> {
  const [, action, mode_name, day_text] = interaction.customId.split(":");
  const mode = mode_name as Mode;
  const day = Number(day_text);
  const user_id = interaction.user.id;

  if (day !== current_day()) {
    await interaction.reply({
      content: "This puzzle is over. Use `/loldle` to play today's!",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (load_player(user_id).active_day !== day) {
    await interaction.reply({
      content: NO_GAME,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (action === "share") {
    const state = load_state(user_id, day, mode);
    if (state.progress.status !== "won") return;
    await interaction.reply({
      content: `<@${user_id}>\n${share_text(state)}`,
      allowedMentions: { parse: [] },
    });
    return;
  }

  await interaction.deferUpdate();

  if (action === "next") {
    const next = next_mode(user_id, day);
    if (!next) return;
    activate(interaction, day, next);
    await show(interaction, load_state(user_id, day, next));
    return;
  }

  const state = load_state(user_id, day, mode);
  if (action === "surrender") {
    surrender(state);
  } else if (action.startsWith("clue-")) {
    open_clue(state, action.slice("clue-".length) as ClueName);
  } else if (action.startsWith("bonus-")) {
    answer_bonus(state, action.slice("bonus-".length) as SpellSlot);
  } else if (action === "gray") {
    state.player.gray_filter = !state.player.gray_filter;
    save_player(state.player);
  } else if (action === "rotation") {
    state.player.random_rotation = !state.player.random_rotation;
    save_player(state.player);
  }
  await show(interaction, state);
}
