import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { getOrCreateControl } from "@/lib/telemetry";

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  try {
    await getOrCreateControl(user.id);
    const sql = getSql();
    await sql`
      UPDATE control_states
      SET
        motor_speed = 0,
        nozzle_on = FALSE,
        servo_push = FALSE,
        conveyor_on = FALSE,
        conveyor_speed = 0,
        uv_light_on = FALSE,
        blower_on = FALSE,
        blower_speed = 0,
        stage = 'idle',
        updated_at = NOW()
      WHERE user_id = ${user.id}::uuid
    `;
    const updated = await getOrCreateControl(user.id);
    return NextResponse.json({ ok: true, control: updated });
  } catch (err) {
    console.error("Reset pipeline error:", err);
    return NextResponse.json({ detail: "Gagal mereset pipeline" }, { status: 500 });
  }
}
