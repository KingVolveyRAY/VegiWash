import { NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`SELECT NOW() AS server_time, current_database() AS db_name`;
    return NextResponse.json({
      name: "VegiWash WashOps API",
      status: "ok",
      database: rows[0]?.db_name ?? "neondb",
      server_time: rows[0]?.server_time,
    });
  } catch (err) {
    return NextResponse.json(
      { status: "error", detail: err instanceof Error ? err.message : "Database unavailable" },
      { status: 500 }
    );
  }
}
