import { prisma } from "../prisma";
import { runProviderSync } from "./sync-engine";

export async function runAllEnabledProvidersSync(syncType: "SCHEDULED" | "MANUAL" = "SCHEDULED") {
  const providers = await prisma.accommodationProvider.findMany({
    where: { isEnabled: true },
    orderBy: { code: "asc" },
  });

  const summary: Array<{
    code: string;
    name: string;
    result: Awaited<ReturnType<typeof runProviderSync>>;
  }> = [];

  for (const p of providers) {
    if (p.code === "owner_direct") continue;
    try {
      const result = await runProviderSync(p.code, syncType, { province: "bangkok", limit: 30 });
      summary.push({ code: p.code, name: p.name, result });
    } catch (err) {
      summary.push({
        code: p.code,
        name: p.name,
        result: {
          status: "FAILED",
          message: err instanceof Error ? err.message : "Unknown sync error",
        },
      });
    }
  }

  return {
    executedAt: new Date().toISOString(),
    providersProcessed: summary.length,
    summary,
  };
}
