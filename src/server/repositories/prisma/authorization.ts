/**
 * Pure ownership guard used across server services and tested directly in unit tests.
 * Always throws an AuthorizationError on mismatch so callers never leak record existence.
 */
export class AuthorizationError extends Error {
  readonly status: number;
  constructor(message = "Forbidden", status = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export function assertRecordOwner(
  recordUserId: string | null | undefined,
  sessionUserId: string
): void {
  if (!sessionUserId || !recordUserId || recordUserId !== sessionUserId) {
    throw new AuthorizationError("You do not have permission to access this resource.", 403);
  }
}
