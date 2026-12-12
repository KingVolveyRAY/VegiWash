import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  try {
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, started_at, ended_at, avg_ph, avg_turbidity, cleanliness_score
      FROM wash_sessions
      WHERE user_id = ${user.id}::uuid AND status = 'completed'
      ORDER BY ended_at DESC
      LIMIT 1
    `;

    if (!rows.length) {
      return NextResponse.json({
        available: false,
        line1: "VegiWash Ready",
        line2: "No session yet",
        line3: "Start from console",
        line4: "",
      });
    }

    const s = rows[0];
    const started = new Date(String(s.started_at)).getTime();
    const ended = s.ended_at ? new Date(String(s.ended_at)).getTime() : started;
    const durationS = Math.max(0, Math.round((ended - started) / 1000));
    const ph = Number(s.avg_ph ?? 0);
    const tu = Number(s.avg_turbidity ?? 0);
    const score = s.cleanliness_score != null ? Number(s.cleanliness_score) : null;
    const scoreStr = score != null ? `${Math.round(score)}` : "--";
    const shortId = String(s.id).slice(0, 8);

    return NextResponse.json({
      available: true,
      session_id: shortId,
      duration_s: durationS,
      avg_ph: Number(ph.toFixed(2)),
      avg_turbidity: Number(tu.toFixed(1)),
      cleanliness_score: score,
      line1: "VegiWash - DONE",
      line2: `pH:${ph.toFixed(2)} NTU:${tu.toFixed(1)}`,
      line3: `Clean:${scoreStr}% T:${durationS}s`,
      line4: `ID:${shortId}`,
    });
  } catch (err) {
    console.error("LCD summary error:", err);
    return NextResponse.json({ detail: "Gagal memuat ringkasan LCD" }, { status: 500 });
  }
}
