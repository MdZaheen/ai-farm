/**
 * config/env.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for all environment variables.
 *
 * Rules:
 *  - All vars are read ONCE here and exported as typed constants.
 *  - Variables WITHOUT the NEXT_PUBLIC_ prefix are server-only.
 *    Next.js strips them from the client bundle at build time.
 *  - Throws at startup if a required variable is missing — fail fast,
 *    never silently serve broken requests.
 * ─────────────────────────────────────────────────────────────────────────────
 */

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(
      `[config/env] Missing required environment variable: "${key}"\n` +
      `Add it to your .env.local file. See .env.example for reference.`
    );
  }
  return value;
}

// ─── Server-only variables ────────────────────────────────────────────────────
// These are NEVER exposed to the browser — no NEXT_PUBLIC_ prefix.

export const env = {
  /** MongoDB Atlas connection string */
  MONGODB_URI: requireEnv("MONGODB_URI"),

  /** OpenWeatherMap API key */
  WEATHER_API_KEY: requireEnv("WEATHER_API_KEY"),

  /** Python ML API base URL (e.g. http://localhost:8000) */
  PYTHON_API_URL: requireEnv("PYTHON_API_URL"),
} as const;
