import crypto from "node:crypto";
import { ensureSchema, getSql } from "./db";
import { notifyWithCooldown } from "./push";

export interface ControlRow {
  user_id: string;
  motor_speed: number;
  nozzle_on: boolean;
  servo_push: boolean;
  conveyor_on: boolean;
  conveyor_speed: number;
  uv_light_on: boolean;
  blower_on: boolean;
  blower_speed: number;
  stage: "idle" | "washing" | "sterilizing" | "drying" | "done";
  auto_mode: boolean;
  threshold_turbidity: number;
  threshold_ph_min: number;
  threshold_ph_max: number;
  updated_at: string;
}

export interface SensorRow {
  id: string;
  user_id: string;
  ph: number;
  turbidity: number;
  motor_speed: number;
  nozzle_on: boolean;
  servo_position: number;
  source: "simulator" | "esp32";
  timestamp: string;
}

export async function getOrCreateControl(userId: string): Promise<ControlRow> {
  await ensureSchema();
  const sql = getSql();

  await sql`
    INSERT INTO control_states (user_id)
    VALUES (${userId}::uuid)
    ON CONFLICT (user_id) DO NOTHING
  `;

  const rows = await sql`
    SELECT
      user_id, motor_speed, nozzle_on, servo_push,
      conveyor_on, conveyor_speed, uv_light_on,
      blower_on, blower_speed, stage, auto_mode,
      threshold_turbidity, threshold_ph_min, threshold_ph_max, updated_at
    FROM control_states
    WHERE user_id = ${userId}::uuid
    LIMIT 1
  `;

  const r = rows[0];
  return {
    user_id: String(r.user_id),
    motor_speed: Number(r.motor_speed),
    nozzle_on: Boolean(r.nozzle_on),
    servo_push: Boolean(r.servo_push),
    conveyor_on: Boolean(r.conveyor_on),
    conveyor_speed: Number(r.conveyor_speed),
    uv_light_on: Boolean(r.uv_light_on),
    blower_on: Boolean(r.blower_on),
    blower_speed: Number(r.blower_speed),
    stage: (String(r.stage) || "idle") as ControlRow["stage"],
    auto_mode: Boolean(r.auto_mode),
    threshold_turbidity: Number(r.threshold_turbidity),
    threshold_ph_min: Number(r.threshold_ph_min),
    threshold_ph_max: Number(r.threshold_ph_max),
    updated_at: new Date(String(r.updated_at)).toISOString(),
  };
}

export async function evaluateSafetyThresholds(
  userId: string,
  control: ControlRow,
  ph: number,
  turbidity: number
): Promise<boolean> {
  const sql = getSql();
  let autoStopped = false;

  if (control.auto_mode && turbidity > control.threshold_turbidity && control.motor_speed > 0) {
    await sql`
      UPDATE control_states
      SET motor_speed = 0, nozzle_on = FALSE, updated_at = NOW()
      WHERE user_id = ${userId}::uuid
    `;
    autoStopped = true;
    await notifyWithCooldown(
      userId,
      "auto_stop",
      "Auto Stop Aktif",
      `Turbidity ${turbidity.toFixed(1)} NTU melebihi batas ${control.threshold_turbidity.toFixed(0)} NTU. Mesin dihentikan otomatis.`,
      60
    );
  } else if (turbidity > control.threshold_turbidity && control.motor_speed > 0) {
    await notifyWithCooldown(
      userId,
      "turbidity_high",
      "Kekeruhan Air Tinggi",
      `Turbidity ${turbidity.toFixed(1)} NTU melewati batas ${control.threshold_turbidity.toFixed(0)} NTU. Pertimbangkan ganti air.`,
      180
    );
  }

  if (control.motor_speed > 0) {
    if (ph < control.threshold_ph_min) {
      await notifyWithCooldown(
        userId,
        "ph_low",
        "pH Air Terlalu Asam",
        `pH ${ph.toFixed(2)} di bawah batas ${control.threshold_ph_min.toFixed(1)}. Periksa kualitas air bilasan.`,
        180
      );
    } else if (ph > control.threshold_ph_max) {
      await notifyWithCooldown(
        userId,
        "ph_high",
        "pH Air Terlalu Basa",
        `pH ${ph.toFixed(2)} di atas batas ${control.threshold_ph_max.toFixed(1)}. Periksa kualitas air bilasan.`,
        180
      );
    }
  }

  return autoStopped;
}

/**
 * Serverless-native simulator: when live ESP32 hardware hasn't pushed in the last 12s
 * and no reading exists in the last 2.4s, synthesizes one realistic reading coupled
 * to current motor/nozzle/stage states so the dashboard stays alive on Vercel without daemons.
 */
export async function getLatestOrSimulate(userId: string): Promise<SensorRow> {
  await ensureSchema();
  const sql = getSql();

  const latestRows = await sql`
    SELECT id, user_id, ph, turbidity, motor_speed, nozzle_on, servo_position, source, recorded_at
    FROM sensor_readings
    WHERE user_id = ${userId}::uuid
    ORDER BY recorded_at DESC
    LIMIT 1
  `;

  const now = Date.now();
  if (latestRows.length) {
    const last = latestRows[0];
    const ageMs = now - new Date(String(last.recorded_at)).getTime();
    const isFreshHardware = String(last.source) === "esp32" && ageMs < 15000;
    const isFreshSim = ageMs < 2400;
    if (isFreshHardware || isFreshSim) {
      return mapSensorRow(last);
    }
  }

  const control = await getOrCreateControl(userId);
  const prevPh = latestRows.length ? Number(latestRows[0].ph) : 7.18;
  const prevTu = latestRows.length ? Number(latestRows[0].turbidity) : 8.5;

  // Smooth mean-reverting telemetry physics tied to actual actuator state
  const targetPh = control.nozzle_on ? 7.12 : 7.24;
  const ph = Number(
    Math.max(5.5, Math.min(9.0, prevPh + (targetPh - prevPh) * 0.35 + (Math.random() - 0.5) * 0.24)).toFixed(2)
  );

  const washLoad = control.motor_speed > 0 ? 14 + (control.motor_speed / 100) * 34 : 6.5;
  const rinseEffect = control.nozzle_on ? 0.78 : 1.0;
  const targetTu = washLoad * rinseEffect;
  const turbidity = Number(
    Math.max(1.8, prevTu + (targetTu - prevTu) * 0.38 + (Math.random() - 0.45) * 4.5).toFixed(1)
  );

  const id = crypto.randomUUID();
  const servoPos = control.servo_push ? 120 : 0;

  const inserted = await sql`
    INSERT INTO sensor_readings (id, user_id, ph, turbidity, motor_speed, nozzle_on, servo_position, source)
    VALUES (
      ${id}::uuid,
      ${userId}::uuid,
      ${ph},
      ${turbidity},
      ${control.motor_speed},
      ${control.nozzle_on},
      ${servoPos},
      'simulator'
    )
    RETURNING id, user_id, ph, turbidity, motor_speed, nozzle_on, servo_position, source, recorded_at
  `;

  // Trim excess old readings opportunistically to keep Neon egress & storage lean
  if (Math.random() < 0.08) {
    await sql`
      DELETE FROM sensor_readings
      WHERE user_id = ${userId}::uuid
        AND id NOT IN (
          SELECT id FROM sensor_readings
          WHERE user_id = ${userId}::uuid
          ORDER BY recorded_at DESC
          LIMIT 300
        )
    `;
  }

  await evaluateSafetyThresholds(userId, control, ph, turbidity);
  return mapSensorRow(inserted[0]);
}

export function mapSensorRow(r: Record<string, unknown>): SensorRow {
  return {
    id: String(r.id),
    user_id: String(r.user_id),
    ph: Number(r.ph),
    turbidity: Number(r.turbidity),
    motor_speed: Number(r.motor_speed),
    nozzle_on: Boolean(r.nozzle_on),
    servo_position: Number(r.servo_position),
    source: String(r.source) === "esp32" ? "esp32" : "simulator",
    timestamp: new Date(String(r.recorded_at)).toISOString(),
  };
}
