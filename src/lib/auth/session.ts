import "server-only";
import { NextResponse } from "next/server";
import { auth } from "./auth";
import { isDatabaseConfigured } from "@/lib/prisma/client";

export interface AuthenticatedSession {
  userId: string;
  email?: string | null;
  name?: string | null;
}

export async function getAuthenticatedUser(): Promise<AuthenticatedSession | null> {
  if (!process.env.AUTH_SECRET) {
    return null;
  }
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return null;
    return {
      userId,
      email: session.user?.email,
      name: session.user?.name,
    };
  } catch {
    return null;
  }
}

export async function requireApiAuth(): Promise<
  | { ok: true; session: AuthenticatedSession }
  | { ok: false; response: NextResponse }
> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Database is not configured. Set DATABASE_URL to enable cloud persistence." },
        { status: 503 }
      ),
    };
  }

  const session = await getAuthenticatedUser();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  return { ok: true, session };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "local";
}
