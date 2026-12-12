import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSchema, getSql } from "@/lib/db";
import { attachAuthCookie, signToken, verifyPassword } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { detail: parsed.error.issues[0]?.message || "Data login tidak valid" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    await ensureSchema();
    const sql = getSql();

    const rows = await sql`
      SELECT id, email, name, password_hash, created_at
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `;

    if (!rows.length) {
      return NextResponse.json({ detail: "Email atau password salah" }, { status: 401 });
    }

    const row = rows[0];
    const ok = await verifyPassword(parsed.data.password, String(row.password_hash));
    if (!ok) {
      return NextResponse.json({ detail: "Email atau password salah" }, { status: 401 });
    }

    const userId = String(row.id);
    const token = await signToken(userId);
    const user = {
      id: userId,
      email: String(row.email),
      name: String(row.name),
      created_at: new Date(String(row.created_at)).toISOString(),
    };

    const res = NextResponse.json({
      access_token: token,
      token_type: "bearer",
      user,
    });
    return attachAuthCookie(res, token);
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ detail: "Gagal masuk ke sistem" }, { status: 500 });
  }
}
