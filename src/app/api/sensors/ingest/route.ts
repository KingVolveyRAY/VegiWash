import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";
import { evaluateSafetyThresholds, getOrCreateControl } from "@/lib/telemetry";

const ingestSchema = z.object({
  ph: z.number().min(0).max(14),
  turbidity: z.number().min(0).max(500),
  motor_speed: z.number().int().min(0).max(100).optional().default(0),
  nozzle_on: z.boolean().optional().default(false),
  servo_position: z.number().int().min(0).max(180).optional().default(0),
});

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  try {
    const body = await req.json();
    const parsed = ingestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { detail: parsed.error.issues[0]?.message || "Payload sensor tidak valid" },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getSql();
    const id = crypto.randomUUID();
    const d = parsed.data;

    await sql`
      INSERT INTO sensor_readings (id, user_id, ph, turbidity, motor_speed, nozzle_on, servo_position, source)
      VALUES (${id}::uuid, ${user.id}::uuid, ${d.ph}, ${d.turbidity}, ${d.motor_speed}, ${d.nozzle_on}, ${d.servo_position}, 'esp32')
    `;

    const control = await getOrCreateControl(user.id);
    const autoStopped = await evaluateSafetyThresholds(user.id, control, d.ph, d.turbidity);

    return NextResponse.json({ ok: true, id, auto_stopped: autoStopped });
  } catch (err) {
    console.error("Sensor ingest error:", err);
    return NextResponse.json({ detail: "Gagal menyimpan telemetri sensor" }, { status: 500 });
  }
}
