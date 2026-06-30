import {
  Client,
  REST,
  Routes,
  Events,
  Collection,
  SlashCommandBuilder,
  MessageFlags,
} from "discord.js";
import type {
  ClientOptions,
  ApplicationCommandDataResolvable,
  ChatInputCommandInteraction,
  AutocompleteInteraction,
  Interaction,
} from "discord.js";
import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { has_active_game } from "./functions/active_game_registry";

dotenv.config();

type CommandModule = {
  command: SlashCommandBuilder;
  execute?: (interaction: ChatInputCommandInteraction) => Promise<void>;
  autocomplete?: (interaction: AutocompleteInteraction) => Promise<void>;
};

class Bot extends Client {
  private static readonly _srcPath = "./commands";
  private commands: Collection<string, CommandModule>;
  public rest: REST;

  constructor(options: ClientOptions) {
    super(options);

    this.commands = new Collection();
    this.rest = new REST({ version: "10" }).setToken(process.env.TOKEN || "");
  }

  public async start(): Promise<void> {
    this.once(Events.ClientReady, this.onReady.bind(this));
    this.on(Events.InteractionCreate, this.onInteractionCreate.bind(this));
    this.on(Events.Error, this.onError.bind(this));
    this.on(Events.ShardError, this.onShardError.bind(this));
    this.on(Events.Warn, this.onWarn.bind(this));

    await this.login(process.env.TOKEN);
  }

  private async onReady(client: Client): Promise<void> {
    if (!client.user) {
      console.error("User is null, cannot set activity");
      return;
    }

    console.log(`Ready! Logged in as ${client.user.tag}`);

    this.loadCommands();
    await this.uploadCommands();
  }

  private async onInteractionCreate(interaction: Interaction): Promise<void> {
    if (interaction.isAutocomplete()) {
      const command = this.commands.get(interaction.commandName);
      if (command?.autocomplete) {
        try {
          await command.autocomplete(interaction as AutocompleteInteraction);
        } catch (error) {
          console.error("Autocomplete error:", error);
        }
      }
      return;
    }

    if (!interaction.isChatInputCommand()) return;

    const isGameCommand =
      interaction.commandName === "guess" ||
      interaction.commandName === "surrender";

    if (isGameCommand) {
      if (has_active_game(interaction.user.id, interaction.channelId)) {
        return;
      }

      await interaction.reply({
        content: "No active game. Use `/loldle` to start one!",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const command = this.commands.get(interaction.commandName);

    if (!command) {
      console.error(
        `No command matching ${interaction.commandName} was found.`,
      );
      return;
    }

    if (!command.execute) {
      console.error(
        `Command "${interaction.commandName}" has no execute handler.`,
      );
      return;
    }

    try {
      await command.execute(interaction as ChatInputCommandInteraction);
    } catch (error) {
      console.error(error);
      const typedInteraction = interaction as ChatInputCommandInteraction;
      if (typedInteraction.replied || typedInteraction.deferred) {
        await typedInteraction.followUp({
          content: "There was an error while executing this command!",
          flags: MessageFlags.Ephemeral,
        });
      } else {
        await typedInteraction.reply({
          content: "There was an error while executing this command!",
          flags: MessageFlags.Ephemeral,
        });
      }
    }
  }

  private onError(error: Error): void {
    console.error("The client encountered an error:", error);
  }

  private onShardError(error: Error): void {
    console.error("A websocket connection encountered an error:", error);
  }

  private onWarn(info: string): void {
    console.warn("Warning:", info);
  }

  private loadCommands(): void {
    const commandsPath = path.join(__dirname, Bot._srcPath);

    const commandFiles = fs
      .readdirSync(commandsPath, { withFileTypes: true })
      .filter((filent) => filent.isFile())
      .map((filent) => filent.name);

    for (const file of commandFiles) {
      const data: CommandModule = require(`${commandsPath}/${file}`);
      this.commands.set(data.command.name, data);
    }
  }

  private async uploadCommands(): Promise<void> {
    const commands: ApplicationCommandDataResolvable[] = [];
    this.commands.forEach((command) => {
      commands.push(command.command.toJSON());
    });

    try {
      if (process.env.ENVIRONNEMENT === "dev") {
        await this.rest.put(
          Routes.applicationGuildCommands(
            process.env.APPLICATION_ID || "",
            process.env.GUILD_ID || "",
          ),
          { body: commands },
        );
      } else {
        await this.rest.put(
          Routes.applicationCommands(process.env.APPLICATION_ID || ""),
          { body: commands },
        );
      }
    } catch (error) {
      console.error(error);
    }
  }
}

export default Bot;
