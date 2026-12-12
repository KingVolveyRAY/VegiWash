import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";
import { getOrCreateControl } from "@/lib/telemetry";
import { sendPushToUser } from "@/lib/push";

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  try {
    await ensureSchema();
    await getOrCreateControl(user.id);
    const sql = getSql();
    const id = crypto.randomUUID();

    const rows = await sql`
      INSERT INTO wash_sessions (id, user_id, status)
      VALUES (${id}::uuid, ${user.id}::uuid, 'running')
      RETURNING id, user_id, started_at, ended_at, avg_ph, avg_turbidity, cleanliness_score, notes, status
    `;

    await sql`
      UPDATE control_states
      SET stage = 'washing', motor_speed = 60, nozzle_on = TRUE, updated_at = NOW()
      WHERE user_id = ${user.id}::uuid
    `;

    await sendPushToUser(
      user.id,
      "Sesi Pencucian Dimulai",
      "Motor pencuci 60% dan nozzle air aktif. Pantau pH serta kekeruhan air di console."
    );

    const r = rows[0];
    return NextResponse.json({
      id: String(r.id),
      user_id: String(r.user_id),
      started_at: new Date(String(r.started_at)).toISOString(),
      ended_at: null,
      avg_ph: null,
      avg_turbidity: null,
      cleanliness_score: null,
      notes: null,
      status: String(r.status),
    });
  } catch (err) {
    console.error("Start session error:", err);
    return NextResponse.json({ detail: "Gagal memulai sesi pencucian" }, { status: 500 });
  }
}
