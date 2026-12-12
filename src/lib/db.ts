import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let cachedSql: NeonQueryFunction<false, false> | null = null;
let schemaReadyPromise: Promise<void> | null = null;

export function getDatabaseUrl(): string {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL ||
    process.env.DATABASE_URL_UNPOOLED;
  if (!url) {
    throw new Error(
      "Database URL not found. Connect Neon Postgres (DATABASE_URL or POSTGRES_URL) in environment variables."
    );
  }
  return url;
}

export function getSql(): NeonQueryFunction<false, false> {
  if (!cachedSql) {
    cachedSql = neon(getDatabaseUrl());
  }
  return cachedSql;
}

/**
 * Ensures tables exist once per cold start so zero-config Vercel deployments
 * connected to a fresh Neon branch boot without manual SQL steps.
 */
export async function ensureSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS users (
          id UUID PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS control_states (
          user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          motor_speed INTEGER NOT NULL DEFAULT 0,
          nozzle_on BOOLEAN NOT NULL DEFAULT FALSE,
          servo_push BOOLEAN NOT NULL DEFAULT FALSE,
          conveyor_on BOOLEAN NOT NULL DEFAULT FALSE,
          conveyor_speed INTEGER NOT NULL DEFAULT 0,
          uv_light_on BOOLEAN NOT NULL DEFAULT FALSE,
          blower_on BOOLEAN NOT NULL DEFAULT FALSE,
          blower_speed INTEGER NOT NULL DEFAULT 0,
          stage TEXT NOT NULL DEFAULT 'idle',
          auto_mode BOOLEAN NOT NULL DEFAULT FALSE,
          threshold_turbidity DOUBLE PRECISION NOT NULL DEFAULT 50.0,
          threshold_ph_min DOUBLE PRECISION NOT NULL DEFAULT 6.0,
          threshold_ph_max DOUBLE PRECISION NOT NULL DEFAULT 8.5,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS sensor_readings (
          id UUID PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          ph DOUBLE PRECISION NOT NULL,
          turbidity DOUBLE PRECISION NOT NULL,
          motor_speed INTEGER NOT NULL DEFAULT 0,
          nozzle_on BOOLEAN NOT NULL DEFAULT FALSE,
          servo_position INTEGER NOT NULL DEFAULT 0,
          source TEXT NOT NULL DEFAULT 'simulator',
          recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_sensor_readings_user_time
        ON sensor_readings (user_id, recorded_at DESC)
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS wash_sessions (
          id UUID PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          ended_at TIMESTAMPTZ,
          avg_ph DOUBLE PRECISION,
          avg_turbidity DOUBLE PRECISION,
          cleanliness_score INTEGER,
          notes TEXT,
          status TEXT NOT NULL DEFAULT 'running'
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_wash_sessions_user_started
        ON wash_sessions (user_id, started_at DESC)
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS ai_analyses (
          id UUID PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          session_id UUID REFERENCES wash_sessions(id) ON DELETE SET NULL,
          score INTEGER NOT NULL,
          description TEXT NOT NULL,
          recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
          mode TEXT NOT NULL DEFAULT 'gemini',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS push_subscriptions (
          id SERIAL PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          endpoint TEXT NOT NULL,
          keys JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (user_id, endpoint)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS notif_cooldowns (
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          alert_type TEXT NOT NULL,
          last_sent TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, alert_type)
        )
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}
