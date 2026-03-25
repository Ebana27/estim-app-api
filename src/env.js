// Import conditionnel de dotenv seulement si on est en Node.js
let dotenvConfig;
if (typeof process !== 'undefined' && process.env) {
  const dotenv = await import("dotenv");
  dotenvConfig = dotenv.config;
}

let loaded = false;

export function loadLocalEnv() {
  // Ne charger dotenv que si on est dans un environnement Node.js (pas Worker)
  if (typeof process === 'undefined' || !process.env || !dotenvConfig) {
    return;
  }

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