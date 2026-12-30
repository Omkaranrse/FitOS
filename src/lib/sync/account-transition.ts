/**
 * Pure account-transition decision helper.
 * Guarantees User A's in-memory state can never remain visible after logout
 * or after User B signs in.
 */
export type AccountTransition =
  | { action: "none" }
  | { action: "load_cloud"; userId: string }
  | { action: "clear_and_load_cloud"; previousUserId: string; nextUserId: string }
  | { action: "clear_to_guest"; previousUserId: string }
  | { action: "load_guest" };

export function resolveAccountTransition(
  previousUserId: string | null,
  nextUserId: string | null,
  hasInitialized: boolean
): AccountTransition {
  if (!hasInitialized) {
    return nextUserId
      ? { action: "load_cloud", userId: nextUserId }
      : { action: "load_guest" };
  }

  if (previousUserId === nextUserId) {
    return { action: "none" };
  }

  if (previousUserId && !nextUserId) {
    return { action: "clear_to_guest", previousUserId };
  }

  if (previousUserId && nextUserId && previousUserId !== nextUserId) {
    return { action: "clear_and_load_cloud", previousUserId, nextUserId };
  }

  if (!previousUserId && nextUserId) {
    return { action: "load_cloud", userId: nextUserId };
  }

  return { action: "none" };
}
