export type StorageMode = "guest" | "cloud";

export type SyncState = "local_only" | "syncing" | "synced" | "offline" | "error";

export interface SyncStatusSnapshot {
  mode: StorageMode;
  state: SyncState;
  lastSyncedAt: string | null;
  errorMessage: string | null;
}

export const INITIAL_SYNC_STATUS: SyncStatusSnapshot = {
  mode: "guest",
  state: "local_only",
  lastSyncedAt: null,
  errorMessage: null,
};

export function getSyncLabel(state: SyncState): string {
  switch (state) {
    case "local_only":
      return "Local only";
    case "syncing":
      return "Syncing";
    case "synced":
      return "Synced";
    case "offline":
      return "Offline";
    case "error":
      return "Sync failed";
  }
}

export function formatApiErrorMessage(status: number, fallback: string): string {
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You do not have permission to access this record.";
  if (status === 404) return "The requested record could not be found.";
  if (status === 503) {
    return "Database unavailable. Verify DATABASE_URL is reachable (Supabase Session Pooler for IPv4).";
  }
  return fallback;
}
