import { Client, Events, Interaction, MessageFlags } from "discord.js";
import {
  register_active_game,
  unregister_active_game,
} from "./active_game_registry";
import { trigger_stop } from "./stop_game_registry";

const GAME_TIMEOUT_MS = 10 * 60 * 1000;

export function startGuessCollector(
  client: Client,
  userId: string,
  channelId: string,
  onGuessReceived: (championName: string) => Promise<void>,
): () => void {
  register_active_game(userId, channelId);

  async function interactionListener(interaction: Interaction): Promise<void> {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.user.id !== userId) return;
    if (interaction.channelId !== channelId) return;

    if (interaction.commandName === "surrender") {
      try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        await interaction.deleteReply();
      } catch {}

      await trigger_stop(userId, channelId);
      return;
    }

    if (interaction.commandName !== "guess") return;

    const championName = interaction.options.getString("champion", true);

    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await interaction.deleteReply();
    } catch {}

    await onGuessReceived(championName);
  }

  client.on(Events.InteractionCreate, interactionListener);

  const time_out_handle = setTimeout(async () => {
    await trigger_stop(userId, channelId);
  }, GAME_TIMEOUT_MS);

  function stopGuessCollector(): void {
    clearTimeout(time_out_handle);
    client.off(Events.InteractionCreate, interactionListener);
    unregister_active_game(userId, channelId);
  }

  return stopGuessCollector;
}
