import { config as dotenvConfig } from "dotenv";

let loaded = false;

export function loadLocalEnv() {
  if (loaded) {
    return;
  }

  dotenvConfig();
  dotenvConfig({ path: ".dev.vars", override: false });
  loaded = true;
}

export function getDatabaseUrl(env) {
  return env?.DATABASE_URL ?? process.env.DATABASE_URL;
}