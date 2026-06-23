const stopCallbacks = new Map<string, () => void>();

function build_key(userId: string, channelId: string): string {
  return `${userId}:${channelId}`;
}

export function register_stop_callback(
  userId: string,
  channelId: string,
  stopAll: () => void,
): void {
  stopCallbacks.set(build_key(userId, channelId), stopAll);
}

export function unregister_stop_callback(
  userId: string,
  channelId: string,
): void {
  stopCallbacks.delete(build_key(userId, channelId));
}

export function trigger_stop(userId: string, channelId: string): boolean {
  const key = build_key(userId, channelId);
  const stopAll = stopCallbacks.get(key);
  if (!stopAll) return false;
  stopAll();
  return true;
}
