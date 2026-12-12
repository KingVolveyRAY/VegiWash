import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { getLatestOrSimulate } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  try {
    const reading = await getLatestOrSimulate(user.id);
    return NextResponse.json(reading);
  } catch (err) {
    console.error("Latest sensor error:", err);
    return NextResponse.json({ detail: "Gagal membaca sensor terbaru" }, { status: 500 });
  }
}
