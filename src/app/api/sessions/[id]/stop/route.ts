import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";
import { sendPushToUser } from "@/lib/push";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ detail: "ID sesi tidak valid" }, { status: 400 });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    const found = await sql`
      SELECT id, started_at
      FROM wash_sessions
      WHERE id = ${id}::uuid AND user_id = ${user.id}::uuid
      LIMIT 1
    `;
    if (!found.length) {
      return NextResponse.json({ detail: "Sesi tidak ditemukan" }, { status: 404 });
    }

    const startedAt = new Date(String(found[0].started_at));

    // Aggregate directly in Postgres to avoid overfetching telemetry rows
    const agg = await sql`
      SELECT AVG(ph) AS avg_ph, AVG(turbidity) AS avg_turbidity
      FROM sensor_readings
      WHERE user_id = ${user.id}::uuid AND recorded_at >= ${startedAt.toISOString()}::timestamptz
    `;

    let avgPh = agg[0]?.avg_ph != null ? Number(Number(agg[0].avg_ph).toFixed(2)) : null;
    let avgTu = agg[0]?.avg_turbidity != null ? Number(Number(agg[0].avg_turbidity).toFixed(1)) : null;

    if (avgPh === null || avgTu === null) {
      const fallback = await sql`
        SELECT ph, turbidity
        FROM sensor_readings
        WHERE user_id = ${user.id}::uuid
        ORDER BY recorded_at DESC
        LIMIT 1
      `;
      if (fallback.length) {
        avgPh = avgPh ?? Number(Number(fallback[0].ph).toFixed(2));
        avgTu = avgTu ?? Number(Number(fallback[0].turbidity).toFixed(1));
      }
    }

    const updated = await sql`
      UPDATE wash_sessions
      SET ended_at = NOW(), avg_ph = ${avgPh}, avg_turbidity = ${avgTu}, status = 'completed'
      WHERE id = ${id}::uuid AND user_id = ${user.id}::uuid
      RETURNING id, user_id, started_at, ended_at, avg_ph, avg_turbidity, cleanliness_score, notes, status
    `;

    const durationSec = Math.max(0, Math.round((Date.now() - startedAt.getTime()) / 1000));
    await sendPushToUser(
      user.id,
      "Sesi Pencucian Selesai",
      `Durasi ${durationSec} dtk · pH rata-rata ${avgPh ?? "-"} · Turbidity ${avgTu ?? "-"} NTU`
    );

    const r = updated[0];
    return NextResponse.json({
      id: String(r.id),
      user_id: String(r.user_id),
      started_at: new Date(String(r.started_at)).toISOString(),
      ended_at: r.ended_at ? new Date(String(r.ended_at)).toISOString() : null,
      avg_ph: r.avg_ph != null ? Number(r.avg_ph) : null,
      avg_turbidity: r.avg_turbidity != null ? Number(r.avg_turbidity) : null,
      cleanliness_score: r.cleanliness_score != null ? Number(r.cleanliness_score) : null,
      notes: r.notes ? String(r.notes) : null,
      status: String(r.status),
    });
  } catch (err) {
    console.error("Stop session error:", err);
    return NextResponse.json({ detail: "Gagal menghentikan sesi" }, { status: 500 });
  }
}
