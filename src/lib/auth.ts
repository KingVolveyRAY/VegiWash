import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "./db";

export const AUTH_COOKIE = "vegiwash_token";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

function getJwtSecretBytes(): Uint8Array {
  const configured = process.env.JWT_SECRET;
  if (configured && configured.length >= 16) {
    return new TextEncoder().encode(configured);
  }
  // shortcut: deterministic secret derived from DATABASE_URL when JWT_SECRET is omitted in zero-config Vercel preview; set JWT_SECRET in production.
  const seed = process.env.DATABASE_URL || process.env.POSTGRES_URL || "vegiwash-local-dev";
  const derived = crypto.createHash("sha256").update(`vegiwash-jwt:${seed}`).digest("hex");
  return new TextEncoder().encode(derived);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

export async function signToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecretBytes());
}

export function extractToken(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return req.cookies.get(AUTH_COOKIE)?.value ?? null;
}

export async function getAuthUser(req: NextRequest): Promise<AuthUser | null> {
  const token = extractToken(req);
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes());
    const userId = payload.sub;
    if (!userId) return null;

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, email, name, created_at
      FROM users
      WHERE id = ${userId}::uuid
      LIMIT 1
    `;
    if (!rows.length) return null;
    const row = rows[0];
    return {
      id: String(row.id),
      email: String(row.email),
      name: String(row.name),
      created_at: new Date(String(row.created_at)).toISOString(),
    };
  } catch {
    return null;
  }
}

export function attachAuthCookie(res: NextResponse, token: string): NextResponse {
  res.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export function clearAuthCookie(res: NextResponse): NextResponse {
  res.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export function unauthorizedResponse(): NextResponse {
  return NextResponse.json({ detail: "Autentikasi diperlukan" }, { status: 401 });
}
