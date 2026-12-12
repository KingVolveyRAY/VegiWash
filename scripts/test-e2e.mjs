import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

// Load .env.local for cleanup verification
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
    }
  }
}

const BASE = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";

async function req(urlPath, opts = {}) {
  const res = await fetch(`${BASE}${urlPath}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, data: json };
}

async function run() {
  const testEmail = `e2e-${Date.now()}@vegiwash.test`;
  let userId = null;

  try {
    // 1. Health & Neon DB connectivity
    const health = await req("/api/health");
    assert.equal(health.status, 200, `Health failed: ${JSON.stringify(health.data)}`);
    assert.equal(health.data.status, "ok");
    console.log("PASS 1/12: GET /api/health -> Neon DB connected:", health.data.database);

    // 2. Register
    const reg = await req("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: testEmail, password: "TestPassword123", name: "E2E Operator" }),
    });
    assert.equal(reg.status, 200, `Register failed: ${JSON.stringify(reg.data)}`);
    assert.ok(reg.data.access_token);
    userId = reg.data.user.id;
    const authHeader = { Authorization: `Bearer ${reg.data.access_token}` };
    console.log("PASS 2/12: POST /api/auth/register -> user created:", userId);

    // 3. Login + /me
    const login = await req("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: testEmail, password: "TestPassword123" }),
    });
    assert.equal(login.status, 200);
    const me = await req("/api/auth/me", { headers: authHeader });
    assert.equal(me.status, 200);
    assert.equal(me.data.email, testEmail);
    console.log("PASS 3/12: POST /api/auth/login & GET /api/auth/me");

    // 4. Control GET + POST
    const ctrl1 = await req("/api/control", { headers: authHeader });
    assert.equal(ctrl1.status, 200);
    const ctrl2 = await req("/api/control", {
      method: "POST",
      headers: authHeader,
      body: JSON.stringify({ motor_speed: 75, nozzle_on: true, auto_mode: true, threshold_turbidity: 45 }),
    });
    assert.equal(ctrl2.status, 200);
    assert.equal(ctrl2.data.motor_speed, 75);
    assert.equal(ctrl2.data.nozzle_on, true);
    assert.equal(ctrl2.data.threshold_turbidity, 45);
    console.log("PASS 4/12: GET & POST /api/control (persisted in Neon)");

    // 5. Sensor ingest (ESP32) + Auto-stop safety check
    const ingestOk = await req("/api/sensors/ingest", {
      method: "POST",
      headers: authHeader,
      body: JSON.stringify({ ph: 7.15, turbidity: 18.2, motor_speed: 75, nozzle_on: true, servo_position: 0 }),
    });
    assert.equal(ingestOk.status, 200);
    assert.equal(ingestOk.data.auto_stopped, false);

    // High turbidity triggers auto-stop when auto_mode=true
    const ingestHigh = await req("/api/sensors/ingest", {
      method: "POST",
      headers: authHeader,
      body: JSON.stringify({ ph: 7.2, turbidity: 62.5, motor_speed: 75, nozzle_on: true, servo_position: 0 }),
    });
    assert.equal(ingestHigh.status, 200);
    assert.equal(ingestHigh.data.auto_stopped, true);
    const ctrlAfterStop = await req("/api/control", { headers: authHeader });
    assert.equal(ctrlAfterStop.data.motor_speed, 0);
    console.log("PASS 5/12: POST /api/sensors/ingest + Auto-Stop threshold trigger verified");

    // 6. Latest & History
    const latest = await req("/api/sensors/latest", { headers: authHeader });
    assert.equal(latest.status, 200);
    assert.equal(latest.data.source, "esp32");
    const hist = await req("/api/sensors/history?limit=10", { headers: authHeader });
    assert.equal(hist.status, 200);
    assert.ok(hist.data.length >= 2);
    console.log("PASS 6/12: GET /api/sensors/latest & /api/sensors/history ->", hist.data.length, "rows");

    // 7. Start Session
    const started = await req("/api/sessions/start", { method: "POST", headers: authHeader });
    assert.equal(started.status, 200);
    assert.equal(started.data.status, "running");
    const sessionId = started.data.id;
    console.log("PASS 7/12: POST /api/sessions/start ->", sessionId);

    // 8. Pipeline advance: washing -> sterilizing -> drying -> done
    const adv1 = await req("/api/pipeline/advance", { method: "POST", headers: authHeader });
    assert.equal(adv1.data.stage, "sterilizing");
    assert.equal(adv1.data.uv_light_on, true);
    const adv2 = await req("/api/pipeline/advance", { method: "POST", headers: authHeader });
    assert.equal(adv2.data.stage, "drying");
    assert.equal(adv2.data.blower_on, true);
    assert.equal(adv2.data.uv_light_on, false);
    const adv3 = await req("/api/pipeline/advance", { method: "POST", headers: authHeader });
    assert.equal(adv3.data.stage, "done");
    assert.equal(adv3.data.blower_on, false);
    console.log("PASS 8/12: POST /api/pipeline/advance (washing -> sterilizing -> drying -> done)");

    // 9. AI vegetable analysis (using 1x1 PNG sample payload)
    const tinyPng =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const aiRes = await req("/api/ai/analyze-vegetable", {
      method: "POST",
      headers: authHeader,
      body: JSON.stringify({ image_base64: tinyPng, session_id: sessionId }),
    });
    assert.equal(aiRes.status, 200, `AI analyze failed: ${JSON.stringify(aiRes.data)}`);
    assert.ok(aiRes.data.cleanliness_score >= 0 && aiRes.data.cleanliness_score <= 100);
    console.log("PASS 9/12: POST /api/ai/analyze-vegetable -> score:", aiRes.data.cleanliness_score, "mode:", aiRes.data.mode);

    // 10. Stop session + LCD Summary
    const stopped = await req(`/api/sessions/${sessionId}/stop`, { method: "POST", headers: authHeader });
    assert.equal(stopped.status, 200);
    assert.equal(stopped.data.status, "completed");

    const lcd = await req("/api/sessions/lcd-summary", { headers: authHeader });
    assert.equal(lcd.status, 200);
    assert.equal(lcd.data.available, true);
    assert.equal(lcd.data.line1, "VegiWash - DONE");
    console.log("PASS 10/12: POST /api/sessions/[id]/stop & GET /api/sessions/lcd-summary ->", lcd.data.line2, "|", lcd.data.line3);

    // 11. Pipeline reset + Notifications
    const rst = await req("/api/pipeline/reset", { method: "POST", headers: authHeader });
    assert.equal(rst.status, 200);
    const vapid = await req("/api/notifications/vapid-public");
    assert.equal(vapid.status, 200);
    const testPush = await req("/api/notifications/test", { method: "POST", headers: authHeader });
    assert.equal(testPush.status, 200);
    console.log("PASS 11/12: POST /api/pipeline/reset & Notifications endpoints");

    // 12. Verify SSR pages return 200 HTML
    for (const p of ["/", "/login", "/register", "/dashboard", "/history", "/arduino", "/settings"]) {
      const pageRes = await fetch(`${BASE}${p}`);
      assert.equal(pageRes.status, 200, `Page ${p} returned ${pageRes.status}`);
    }
    console.log("PASS 12/12: All 7 Next.js pages returned HTTP 200");
    console.log("\nALL 12 END-TO-END CHECKS PASSED AGAINST LIVE NEON POSTGRES!");
  } finally {
    // Cleanup temporary E2E test user (CASCADE cleans all child rows)
    if (userId && process.env.DATABASE_URL) {
      const sql = neon(process.env.DATABASE_URL);
      await sql`DELETE FROM users WHERE id = ${userId}::uuid`;
      console.log("Cleaned up E2E test user:", userId);
    }
  }
}

run().catch((err) => {
  console.error("E2E FAILED:", err);
  process.exit(1);
});
