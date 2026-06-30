const stopCallbacks = new Map<string, () => Promise<void>>();

function build_key(userId: string, channelId: string): string {
  return `${userId}:${channelId}`;
}

export function register_stop_callback(
  userId: string,
  channelId: string,
  stopAll: () => Promise<void>,
): void {
  stopCallbacks.set(build_key(userId, channelId), stopAll);
}

export function unregister_stop_callback(
  userId: string,
  channelId: string,
): void {
  stopCallbacks.delete(build_key(userId, channelId));
}

export async function trigger_stop(
  userId: string,
  channelId: string,
): Promise<boolean> {
  const key = build_key(userId, channelId);
  const stopAll = stopCallbacks.get(key);
  if (!stopAll) return false;
  await stopAll();
  return true;
}
