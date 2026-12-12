import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  const rawLimit = Number(req.nextUrl.searchParams.get("limit") || 50);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(100, Math.floor(rawLimit))) : 50;

  try {
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, user_id, started_at, ended_at, avg_ph, avg_turbidity, cleanliness_score, notes, status
      FROM wash_sessions
      WHERE user_id = ${user.id}::uuid
      ORDER BY started_at DESC
      LIMIT ${limit}
    `;

    const sessions = rows.map((r) => ({
      id: String(r.id),
      user_id: String(r.user_id),
      started_at: new Date(String(r.started_at)).toISOString(),
      ended_at: r.ended_at ? new Date(String(r.ended_at)).toISOString() : null,
      avg_ph: r.avg_ph != null ? Number(r.avg_ph) : null,
      avg_turbidity: r.avg_turbidity != null ? Number(r.avg_turbidity) : null,
      cleanliness_score: r.cleanliness_score != null ? Number(r.cleanliness_score) : null,
      notes: r.notes ? String(r.notes) : null,
      status: String(r.status),
    }));

    return NextResponse.json(sessions);
  } catch (err) {
    console.error("List sessions error:", err);
    return NextResponse.json({ detail: "Gagal memuat daftar sesi" }, { status: 500 });
  }
}
