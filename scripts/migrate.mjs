import { neon } from "@neondatabase/serverless";
import fs from "node:fs";
import path from "node:path";

// Load .env.local or .env when executed via node CLI
for (const envFile of [".env.local", ".env"]) {
  const full = path.join(process.cwd(), envFile);
  if (fs.existsSync(full)) {
    const content = fs.readFileSync(full, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      let val = trimmed.slice(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

// Per Neon best practices: use direct (unpooled) URL for schema migrations, falling back to pooled URL
const dbUrl =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL;

if (!dbUrl) {
  console.error("Missing DATABASE_URL_UNPOOLED / DATABASE_URL");
  process.exit(1);
}

const sql = neon(dbUrl);

async function migrate() {
  console.log("Applying VegiWash PostgreSQL schema to Neon...");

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

  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `;
  console.log("Migration complete. Tables:", tables.map((t) => t.table_name).join(", "));
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
