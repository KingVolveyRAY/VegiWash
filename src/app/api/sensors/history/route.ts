import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";
import { mapSensorRow } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  const rawLimit = Number(req.nextUrl.searchParams.get("limit") || 60);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(250, Math.floor(rawLimit))) : 60;

  try {
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, user_id, ph, turbidity, motor_speed, nozzle_on, servo_position, source, recorded_at
      FROM sensor_readings
      WHERE user_id = ${user.id}::uuid
      ORDER BY recorded_at DESC
      LIMIT ${limit}
    `;
    return NextResponse.json(rows.reverse().map(mapSensorRow));
  } catch (err) {
    console.error("Sensor history error:", err);
    return NextResponse.json({ detail: "Gagal membaca riwayat sensor" }, { status: 500 });
  }
}
