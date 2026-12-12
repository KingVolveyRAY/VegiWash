import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSchema, getSql } from "@/lib/db";
import { attachAuthCookie, hashPassword, signToken } from "@/lib/auth";

const registerSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter").max(128),
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { detail: parsed.error.issues[0]?.message || "Data registrasi tidak valid" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const { name, password } = parsed.data;

    await ensureSchema();
    const sql = getSql();

    const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
    if (existing.length) {
      return NextResponse.json({ detail: "Email sudah terdaftar" }, { status: 400 });
    }

    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(password);

    const inserted = await sql`
      INSERT INTO users (id, email, name, password_hash)
      VALUES (${userId}::uuid, ${email}, ${name}, ${passwordHash})
      RETURNING id, email, name, created_at
    `;

    await sql`
      INSERT INTO control_states (user_id)
      VALUES (${userId}::uuid)
      ON CONFLICT (user_id) DO NOTHING
    `;

    const token = await signToken(userId);
    const user = {
      id: String(inserted[0].id),
      email: String(inserted[0].email),
      name: String(inserted[0].name),
      created_at: new Date(String(inserted[0].created_at)).toISOString(),
    };

    const res = NextResponse.json({
      access_token: token,
      token_type: "bearer",
      user,
    });
    return attachAuthCookie(res, token);
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ detail: "Gagal membuat akun" }, { status: 500 });
  }
}
