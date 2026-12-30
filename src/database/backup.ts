import fs from "node:fs";
import path from "node:path";
import { copy_database, database_path } from "./database";

const BACKUPS_KEPT = 7;
const BACKUP_AGE = 24 * 60 * 60 * 1000;
const CHECK_INTERVAL = 60 * 60 * 1000;
const BACKUP_NAME =
  /^loldle-(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})\.sqlite$/;

function list_backups(folder: string): string[] {
  return fs
    .readdirSync(folder)
    .filter((file) => BACKUP_NAME.test(file))
    .sort();
}

function backup_time(file: string): number {
  return Date.parse(file.replace(BACKUP_NAME, "$1T$2:$3:$4Z"));
}

export async function backup_if_needed(
  folder: string,
  now = new Date(),
): Promise<boolean> {
  fs.mkdirSync(folder, { recursive: true });
  const latest = list_backups(folder).pop();
  if (latest) {
    const age = now.getTime() - backup_time(latest);
    if (age >= 0 && age < BACKUP_AGE) return false;
  }

  const partial = path.join(folder, "loldle.sqlite.part");
  fs.rmSync(partial, { force: true });
  await copy_database(partial);
  const stamp = now
    .toISOString()
    .slice(0, 19)
    .replace("T", "_")
    .replace(/:/g, "-");
  fs.renameSync(partial, path.join(folder, `loldle-${stamp}.sqlite`));

  for (const file of list_backups(folder).slice(0, -BACKUPS_KEPT)) {
    fs.rmSync(path.join(folder, file));
  }
  return true;
}

export function start_backups(): void {
  if (database_path === ":memory:") return;
  const folder = path.join(path.dirname(database_path), "backups");
  const run = async () => {
    try {
      if (await backup_if_needed(folder)) console.log("Database backup saved.");
    } catch (error) {
      console.error("Database backup failed:", error);
    }
  };
  void run();
  setInterval(run, CHECK_INTERVAL);
}
