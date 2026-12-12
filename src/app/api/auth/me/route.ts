import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    if (req.nextUrl.searchParams.get("optional") === "1") {
      return NextResponse.json({ authenticated: false, user: null });
    }
    return unauthorizedResponse();
  }
  if (req.nextUrl.searchParams.get("optional") === "1") {
    return NextResponse.json({ authenticated: true, user });
  }
  return NextResponse.json(user);
}
