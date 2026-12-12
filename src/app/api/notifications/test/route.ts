import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  try {
    const sent = await sendPushToUser(
      user.id,
      "Uji Notifikasi VegiWash",
      "Push notification PWA aktif dan terhubung ke akun operator Anda."
    );
    return NextResponse.json({ sent });
  } catch (err) {
    console.error("Test push error:", err);
    return NextResponse.json({ detail: "Gagal mengirim notifikasi uji" }, { status: 500 });
  }
}
