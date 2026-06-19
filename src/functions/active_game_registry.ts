const activeGames = new Set<string>();

function build_key(userId: string, channelId: string): string {
  return `${userId}:${channelId}`;
}

export function register_active_game(userId: string, channelId: string): void {
  activeGames.add(build_key(userId, channelId));
}

export function unregister_active_game(
  userId: string,
  channelId: string,
): void {
  activeGames.delete(build_key(userId, channelId));
}

export function has_active_game(userId: string, channelId: string): boolean {
  return activeGames.has(build_key(userId, channelId));
}
