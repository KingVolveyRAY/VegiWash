import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";
import { getOrCreateControl } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

const controlPatchSchema = z.object({
  motor_speed: z.number().int().min(0).max(100).optional(),
  nozzle_on: z.boolean().optional(),
  servo_push: z.boolean().optional(),
  conveyor_on: z.boolean().optional(),
  conveyor_speed: z.number().int().min(0).max(100).optional(),
  uv_light_on: z.boolean().optional(),
  blower_on: z.boolean().optional(),
  blower_speed: z.number().int().min(0).max(100).optional(),
  stage: z.enum(["idle", "washing", "sterilizing", "drying", "done"]).optional(),
  auto_mode: z.boolean().optional(),
  threshold_turbidity: z.number().min(5).max(300).optional(),
  threshold_ph_min: z.number().min(0).max(14).optional(),
  threshold_ph_max: z.number().min(0).max(14).optional(),
});

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  try {
    const control = await getOrCreateControl(user.id);
    return NextResponse.json(control);
  } catch (err) {
    console.error("Get control error:", err);
    return NextResponse.json({ detail: "Gagal memuat status kontrol" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  try {
    const body = await req.json();
    const parsed = controlPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { detail: parsed.error.issues[0]?.message || "Parameter kontrol tidak valid" },
        { status: 400 }
      );
    }

    await ensureSchema();
    const current = await getOrCreateControl(user.id);
    const next = { ...current, ...parsed.data };

    if (next.threshold_ph_min >= next.threshold_ph_max) {
      return NextResponse.json(
        { detail: "pH Min harus lebih kecil dari pH Max" },
        { status: 400 }
      );
    }

    const sql = getSql();
    await sql`
      UPDATE control_states
      SET
        motor_speed = ${next.motor_speed},
        nozzle_on = ${next.nozzle_on},
        servo_push = ${next.servo_push},
        conveyor_on = ${next.conveyor_on},
        conveyor_speed = ${next.conveyor_speed},
        uv_light_on = ${next.uv_light_on},
        blower_on = ${next.blower_on},
        blower_speed = ${next.blower_speed},
        stage = ${next.stage},
        auto_mode = ${next.auto_mode},
        threshold_turbidity = ${next.threshold_turbidity},
        threshold_ph_min = ${next.threshold_ph_min},
        threshold_ph_max = ${next.threshold_ph_max},
        updated_at = NOW()
      WHERE user_id = ${user.id}::uuid
    `;

    const updated = await getOrCreateControl(user.id);
    return NextResponse.json(updated);
  } catch (err) {
    console.error("Update control error:", err);
    return NextResponse.json({ detail: "Gagal memperbarui kontrol mesin" }, { status: 500 });
  }
}
