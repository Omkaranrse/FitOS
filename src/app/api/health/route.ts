import { NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma/client";
import { getAIProviderConfigStatus } from "@/lib/ai/provider";
import { logEvent } from "@/lib/observability/logger";

export const dynamic = "force-dynamic";

/**
 * Safe operational health check endpoint.
 * Never exposes secrets, hostnames, connection strings, or internal stack traces.
 */
export async function GET() {
  const start = Date.now();
  let databaseOk = false;

  if (isDatabaseConfigured()) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      databaseOk = true;
    } catch {
      logEvent("error", "health.database_unreachable");
    }
  }

  const aiStatus = getAIProviderConfigStatus();
  const status = databaseOk ? "ok" : "degraded";

  return NextResponse.json(
    {
      status,
      checks: {
        database: databaseOk ? "up" : "down",
        authConfigured: Boolean(process.env.AUTH_SECRET?.trim()),
        aiConfigured: aiStatus.configured,
      },
      latencyMs: Date.now() - start,
      timestamp: new Date().toISOString(),
    },
    { status: databaseOk ? 200 : 503 }
  );
}
