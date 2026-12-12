import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { getOrCreateControl } from "@/lib/telemetry";
import { sendPushToUser } from "@/lib/push";

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  try {
    const ctrl = await getOrCreateControl(user.id);
    const sql = getSql();

    if (ctrl.stage === "idle" || ctrl.stage === "done") {
      return NextResponse.json({ detail: "Mulai sesi pencucian terlebih dahulu" }, { status: 400 });
    }

    if (ctrl.stage === "washing") {
      await sql`
        UPDATE control_states
        SET
          motor_speed = 0,
          nozzle_on = FALSE,
          servo_push = TRUE,
          conveyor_on = TRUE,
          conveyor_speed = 60,
          uv_light_on = TRUE,
          stage = 'sterilizing',
          updated_at = NOW()
        WHERE user_id = ${user.id}::uuid
      `;
      await sendPushToUser(
        user.id,
        "Tahap Sterilisasi Aktif",
        "Sayuran masuk konveyor dengan sinar UV-C menyala."
      );
    } else if (ctrl.stage === "sterilizing") {
      await sql`
        UPDATE control_states
        SET
          uv_light_on = FALSE,
          conveyor_on = TRUE,
          conveyor_speed = 40,
          blower_on = TRUE,
          blower_speed = 80,
          servo_push = FALSE,
          stage = 'drying',
          updated_at = NOW()
        WHERE user_id = ${user.id}::uuid
      `;
      await sendPushToUser(
        user.id,
        "Tahap Pengeringan Aktif",
        "Sinar UV-C dimatikan dan blower aktif untuk pengeringan."
      );
    } else if (ctrl.stage === "drying") {
      await sql`
        UPDATE control_states
        SET
          conveyor_on = FALSE,
          conveyor_speed = 0,
          blower_on = FALSE,
          blower_speed = 0,
          uv_light_on = FALSE,
          servo_push = FALSE,
          stage = 'done',
          updated_at = NOW()
        WHERE user_id = ${user.id}::uuid
      `;
      await sendPushToUser(
        user.id,
        "Pipeline Selesai",
        "Sayuran siap dikemas. Semua aktuator telah dimatikan."
      );
    }

    const updated = await getOrCreateControl(user.id);
    return NextResponse.json(updated);
  } catch (err) {
    console.error("Advance pipeline error:", err);
    return NextResponse.json({ detail: "Gagal melanjutkan tahap pipeline" }, { status: 500 });
  }
}
