import { pingDatabase } from "../db/worker.js";

export const healthHandler = (c) =>
  c.json({
    ok: true,
    service: "estim-app-api",
    date: new Date().toISOString(),
  });

export const dbPingHandler = async (c) => {
  const databaseUrl = c.env?.DATABASE_URL;
  const runtime = c.env ? "worker" : "node";
  const startedAt = performance.now();

  if (!databaseUrl) {
    return c.json(
      {
        ok: false,
        error: "DATABASE_URL is not configured",
        runtime,
      },
      500,
    );
  }

  try {
    await pingDatabase(databaseUrl);
  } catch (error) {
    return c.json(
      {
        ok: false,
        runtime,
        error: error?.message || "Database ping failed",
      },
      500,
    );
  }

  return c.json({
    ok: true,
    db: "up",
    runtime,
    latencyMs: Math.round((performance.now() - startedAt) * 100) / 100,
  });
};

export const debugEnvHandler = (c) => {
  const databaseUrl = c.env?.DATABASE_URL;
  const runtime = c.env ? "worker" : "node";
  let parsed = null;
  if (databaseUrl) {
    try {
      const url = new URL(databaseUrl);
      parsed = {
        protocol: url.protocol,
        host: url.host,
        pathname: url.pathname,
        hasUser: Boolean(url.username),
        hasPassword: Boolean(url.password),
        search: url.search,
      };
    } catch {
      parsed = { error: "invalid DATABASE_URL format" };
    }
  }
  return c.json({
    ok: true,
    runtime,
    hasDatabaseUrl: Boolean(databaseUrl),
    databaseUrlLength: databaseUrl ? databaseUrl.length : 0,
    databaseUrlParsed: parsed,
  });
};
