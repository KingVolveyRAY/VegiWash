import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

const subSchema = z.object({
  endpoint: z.string().url(),
  keys: z.record(z.string(), z.string()),
});

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  try {
    const body = await req.json();
    const parsed = subSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ detail: "Data subscription push tidak valid" }, { status: 400 });
    }

    await ensureSchema();
    const sql = getSql();
    await sql`
      INSERT INTO push_subscriptions (user_id, endpoint, keys)
      VALUES (${user.id}::uuid, ${parsed.data.endpoint}, ${JSON.stringify(parsed.data.keys)}::jsonb)
      ON CONFLICT (user_id, endpoint)
      DO UPDATE SET keys = EXCLUDED.keys, created_at = NOW()
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Push subscribe error:", err);
    return NextResponse.json({ detail: "Gagal menyimpan subscription push" }, { status: 500 });
  }
}
