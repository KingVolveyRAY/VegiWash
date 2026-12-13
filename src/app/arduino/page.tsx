"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  CheckIcon,
  CopyIcon,
  CpuIcon,
  KeyIcon,
  MonitorIcon,
  TerminalWindowIcon,
  WifiHighIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Navbar } from "@/components/Navbar";
import { WordReveal } from "@/components/WordReveal";
import { refreshScrollTriggers } from "@/components/SmoothScroll";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

function buildArduinoCode(origin: string, tokenPlaceholder: string) {
  return `// ============================================================
//  VegiWash WashOps - ESP32 Firmware (4-Stage Pipeline)
//  Stage 1: Washing  - DC Motor + Nozzle + Servo + pH/Turbidity
//  Stage 2: Steril   - Conveyor (PWM) + UV-C Light (relay)
//  Stage 3: Drying   - Blower (PWM)
// ============================================================
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <ESP32Servo.h>

const char* ssid       = "YOUR_WIFI_SSID";
const char* password   = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL = "${origin}/api";
const char* JWT_TOKEN  = "${tokenPlaceholder}";

// Stage 1: Washing
#define PH_PIN        34
#define TURBIDITY_PIN 35
#define MOTOR_EN      25
#define MOTOR_IN1     26
#define MOTOR_IN2     27
#define NOZZLE_PIN    14
#define SERVO_PIN     13

// Stage 2: Sterilization
#define CONVEYOR_EN   33
#define CONVEYOR_IN1  32
#define CONVEYOR_IN2  4
#define UV_PIN        16

// Stage 3: Drying
#define BLOWER_EN     17

#define MOTOR_CH      0
#define CONVEYOR_CH   1
#define BLOWER_CH     2

Servo pushServo;

void setup() {
  Serial.begin(115200);
  pinMode(MOTOR_IN1, OUTPUT); pinMode(MOTOR_IN2, OUTPUT);
  pinMode(NOZZLE_PIN, OUTPUT);
  pinMode(CONVEYOR_IN1, OUTPUT); pinMode(CONVEYOR_IN2, OUTPUT);
  pinMode(UV_PIN, OUTPUT);

  ledcSetup(MOTOR_CH, 5000, 8);    ledcAttachPin(MOTOR_EN, MOTOR_CH);
  ledcSetup(CONVEYOR_CH, 5000, 8); ledcAttachPin(CONVEYOR_EN, CONVEYOR_CH);
  ledcSetup(BLOWER_CH, 25000, 8);  ledcAttachPin(BLOWER_EN, BLOWER_CH);

  pushServo.attach(SERVO_PIN);
  pushServo.write(0);

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\\nConnected: " + WiFi.localIP().toString());
}

float readPH() {
  float v = analogRead(PH_PIN) * (3.3 / 4095.0);
  return 7.0 + ((2.5 - v) / 0.18);
}

float readTurbidity() {
  float v = analogRead(TURBIDITY_PIN) * (3.3 / 4095.0);
  float ntu = -1120.4 * v * v + 5742.3 * v - 4352.9;
  return ntu < 0 ? 0 : ntu;
}

void setDCMotor(int ch, int in1, int in2, int pct) {
  if (pct <= 0) { digitalWrite(in1, LOW); digitalWrite(in2, LOW); ledcWrite(ch, 0); }
  else { digitalWrite(in1, HIGH); digitalWrite(in2, LOW); ledcWrite(ch, map(pct, 0, 100, 0, 255)); }
}

void pushVeg() { pushServo.write(120); delay(800); pushServo.write(0); }

void postSensors(float ph, float ntu, int motor, bool nozzle, int servoPos) {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.begin(String(SERVER_URL) + "/sensors/ingest");
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Bearer ") + JWT_TOKEN);

  StaticJsonDocument<256> doc;
  doc["ph"] = ph;
  doc["turbidity"] = ntu;
  doc["motor_speed"] = motor;
  doc["nozzle_on"] = nozzle;
  doc["servo_position"] = servoPos;
  String body; serializeJson(doc, body);
  http.POST(body);
  http.end();
}

struct ControlState {
  int motor_speed; bool nozzle_on; bool servo_push;
  int conveyor_speed; bool conveyor_on; bool uv_light_on;
  int blower_speed; bool blower_on; String stage;
};

bool fetchControl(ControlState &s) {
  HTTPClient http;
  http.begin(String(SERVER_URL) + "/control");
  http.addHeader("Authorization", String("Bearer ") + JWT_TOKEN);
  bool ok = false;
  if (http.GET() == 200) {
    StaticJsonDocument<768> doc;
    if (deserializeJson(doc, http.getString()) == DeserializationError::Ok) {
      s.motor_speed = doc["motor_speed"] | 0;
      s.nozzle_on = doc["nozzle_on"] | false;
      s.servo_push = doc["servo_push"] | false;
      s.conveyor_speed = doc["conveyor_speed"] | 0;
      s.conveyor_on = doc["conveyor_on"] | false;
      s.uv_light_on = doc["uv_light_on"] | false;
      s.blower_speed = doc["blower_speed"] | 0;
      s.blower_on = doc["blower_on"] | false;
      s.stage = String((const char*)(doc["stage"] | "idle"));
      ok = true;
    }
  }
  http.end();
  return ok;
}

unsigned long lastTick = 0;
bool lastServoPush = false;

void loop() {
  if (millis() - lastTick > 3000) {
    lastTick = millis();
    ControlState s = {0, false, false, 0, false, false, 0, false, "idle"};
    if (!fetchControl(s)) return;

    setDCMotor(MOTOR_CH, MOTOR_IN1, MOTOR_IN2, s.motor_speed);
    digitalWrite(NOZZLE_PIN, s.nozzle_on ? HIGH : LOW);
    if (s.servo_push && !lastServoPush) pushVeg();
    lastServoPush = s.servo_push;

    setDCMotor(CONVEYOR_CH, CONVEYOR_IN1, CONVEYOR_IN2, s.conveyor_on ? s.conveyor_speed : 0);
    digitalWrite(UV_PIN, s.uv_light_on ? HIGH : LOW);
    ledcWrite(BLOWER_CH, map(constrain(s.blower_on ? s.blower_speed : 0, 0, 100), 0, 100, 0, 255));

    postSensors(readPH(), readTurbidity(), s.motor_speed, s.nozzle_on, s.servo_push ? 120 : 0);
  }
}`;
}

function buildLcdCode(origin: string, tokenPlaceholder: string) {
  return `// ============================================================
//  VegiWash LCD Display - ESP32 + LCD I2C 20x4
//  Wiring I2C: SDA->GPIO21, SCL->GPIO22, VCC->5V, GND->GND
// ============================================================
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

const char* ssid       = "YOUR_WIFI_SSID";
const char* password   = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL = "${origin}/api";
const char* JWT_TOKEN  = "${tokenPlaceholder}";

LiquidCrystal_I2C lcd(0x27, 20, 4);
String lastSessionId = "";

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  lcd.init();
  lcd.backlight();
  lcd.print("VegiWash WiFi...");
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  lcd.clear();
  lcd.print("VegiWash Ready");
}

void fetchAndDisplay() {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.begin(String(SERVER_URL) + "/sessions/lcd-summary");
  http.addHeader("Authorization", String("Bearer ") + JWT_TOKEN);
  if (http.GET() != 200) { http.end(); return; }

  StaticJsonDocument<512> doc;
  if (deserializeJson(doc, http.getString()) != DeserializationError::Ok) { http.end(); return; }
  http.end();

  if (!doc["available"].as<bool>()) {
    lcd.clear();
    lcd.setCursor(0, 0); lcd.print(doc["line1"].as<const char*>());
    lcd.setCursor(0, 1); lcd.print(doc["line2"].as<const char*>());
    return;
  }

  String sid = doc["session_id"].as<const char*>();
  if (sid == lastSessionId) return;
  lastSessionId = sid;

  lcd.clear();
  lcd.setCursor(0, 0); lcd.print(doc["line1"].as<const char*>());
  lcd.setCursor(0, 1); lcd.print(doc["line2"].as<const char*>());
  lcd.setCursor(0, 2); lcd.print(doc["line3"].as<const char*>());
  lcd.setCursor(0, 3); lcd.print(doc["line4"].as<const char*>());
}

unsigned long lastPoll = 0;
void loop() {
  if (millis() - lastPoll > 5000) {
    lastPoll = millis();
    fetchAndDisplay();
  }
}`;
}

function buildPythonSim(origin: string, tokenPlaceholder: string) {
  return `#!/usr/bin/env python3
"""Simulator ESP32 alternatif untuk uji telemetri VegiWash tanpa hardware fisik."""
import random, time, requests

API = "${origin}/api"
TOKEN = "${tokenPlaceholder}"
HEADERS = {"Authorization": f"Bearer {TOKEN}"}

while True:
    ctrl = requests.get(f"{API}/control", headers=HEADERS, timeout=10).json()
    motor = ctrl.get("motor_speed", 0)
    nozzle = ctrl.get("nozzle_on", False)
    ph = round(7.2 + random.uniform(-0.4, 0.4), 2)
    ntu = round(6 + (motor / 100) * 55 + random.uniform(-4, 8), 1)
    r = requests.post(
        f"{API}/sensors/ingest",
        headers=HEADERS,
        json={"ph": ph, "turbidity": ntu, "motor_speed": motor, "nozzle_on": nozzle},
        timeout=10,
    )
    print(f"[{r.status_code}] pH={ph} NTU={ntu} motor={motor}%")
    time.sleep(3)`;
}

export default function ArduinoPage() {
  const { token, user } = useAuth();
  const [origin, setOrigin] = useState("https://vegiwash.vercel.app");
  const [tab, setTab] = useState<"esp32" | "lcd" | "python">("esp32");
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const tokenDisplay = token ? "PASTE_YOUR_JWT_TOKEN_HERE" : "LOGIN_TERLEBIH_DAHULU_UNTUK_TOKEN";

  const codeMap = {
    esp32: { filename: "esp32_firmware.ino", code: buildArduinoCode(origin, tokenDisplay) },
    lcd: { filename: "lcd_display.ino", code: buildLcdCode(origin, tokenDisplay) },
    python: { filename: "simulator.py", code: buildPythonSim(origin, tokenDisplay) },
  };

  const handleCopy = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      toast.success(`${label} disalin ke clipboard.`);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Gagal menyalin ke clipboard.");
    }
  };

  return (
    <div className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)] pb-16">
      <Navbar />

      <main className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-[var(--md-primary)]">Integrasi Hardware ESP32</span>
            <WordReveal as="h1" immediate text="Firmware ESP32, LCD 20x4 & Simulator" className="text-3xl sm:text-4xl font-extrabold mt-1" />
            <p className="text-sm text-[var(--md-on-surface-variant)] mt-1 max-w-2xl">
              URL server sudah otomatis disesuaikan ke domain aktif Anda (<span className="font-mono text-[var(--md-primary)]">{origin}/api</span>).
            </p>
          </div>

          {user && token && (
            <button
              type="button"
              onClick={() => handleCopy("jwt", token, "Token JWT Operator")}
              data-testid="copy-jwt-btn"
              className="h-11 px-5 rounded-full bg-[var(--md-secondary)] hover:bg-[var(--md-secondary-hover)] text-[var(--md-on-secondary)] font-semibold text-sm inline-flex items-center gap-2 self-start lg:self-auto transition-colors"
            >
              {copied === "jwt" ? <CheckIcon size={17} weight="bold" /> : <KeyIcon size={17} weight="duotone" />}
              <span>{copied === "jwt" ? "Token Disalin" : "Salin Token JWT Akun"}</span>
            </button>
          )}
        </div>

        {/* Hardware Overview Row (varied widths) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <motion.div whileHover={{ y: -3 }} className="md:col-span-5 md-card p-5 space-y-2">
            <CpuIcon size={24} weight="duotone" className="text-[var(--md-primary)]" aria-hidden="true" />
            <h2 className="font-display font-bold text-lg">Daftar Modul Hardware</h2>
            <p className="text-xs sm:text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
              ESP32 + ESP32-CAM, probe pH analog (GPIO 34), sensor turbidity SEN0189 (GPIO 35), driver L298N untuk motor pencuci dan konveyor, relay nozzle &amp; UV-C, servo SG90, serta MOSFET PWM blower.
            </p>
          </motion.div>

          <motion.div whileHover={{ y: -3 }} className="md:col-span-4 md-card-tonal p-5 space-y-2">
            <WifiHighIcon size={24} weight="duotone" className="text-[var(--md-secondary)]" aria-hidden="true" />
            <h2 className="font-display font-bold text-lg">Sinkronisasi REST 3 Detik</h2>
            <p className="text-xs sm:text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
              ESP32 membaca perintah aktuator dari <code className="font-mono text-[var(--md-primary)]">/api/control</code> lalu mengirim pembacaan pH &amp; NTU ke <code className="font-mono text-[var(--md-primary)]">/api/sensors/ingest</code>.
            </p>
          </motion.div>

          <motion.div whileHover={{ y: -3 }} className="md:col-span-3 md-card p-5 space-y-2">
            <MonitorIcon size={24} weight="duotone" className="text-[var(--md-accent)]" aria-hidden="true" />
            <h2 className="font-display font-bold text-lg">Output LCD 20x4</h2>
            <p className="text-xs sm:text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
              Layar I2C memanggil <code className="font-mono text-[var(--md-primary)]">/api/sessions/lcd-summary</code> untuk menampilkan 4 baris ringkasan sesi terakhir.
            </p>
          </motion.div>
        </div>

        {/* Code Tab Viewer */}
        <section className="md-card overflow-hidden" data-testid="firmware-code-viewer">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[var(--md-border)] bg-[var(--md-surface-low)]">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih file kode">
              {(
                [
                  { key: "esp32", label: "esp32_firmware.ino", icon: CpuIcon },
                  { key: "lcd", label: "lcd_display.ino", icon: MonitorIcon },
                  { key: "python", label: "simulator.py", icon: TerminalWindowIcon },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTab(item.key);
                      refreshScrollTriggers();
                    }}
                    data-testid={`code-tab-${item.key}`}
                    className={cn(
                      "h-10 px-4 rounded-full text-xs font-mono font-semibold inline-flex items-center gap-2 transition-colors",
                      active
                        ? "bg-[var(--md-primary)] text-[var(--md-on-primary)]"
                        : "bg-[var(--md-card)] text-[var(--md-on-surface)] border border-[var(--md-border)] hover:border-[var(--md-primary)]"
                    )}
                  >
                    <Icon size={15} weight="duotone" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleCopy(tab, codeMap[tab].code, codeMap[tab].filename)}
              data-testid="copy-active-code-btn"
              className="h-10 px-4 rounded-full bg-[var(--md-card)] border border-[var(--md-border)] hover:border-[var(--md-primary)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              {copied === tab ? <CheckIcon size={15} weight="bold" className="text-[var(--md-primary)]" /> : <CopyIcon size={15} />}
              <span>{copied === tab ? "Tersalin" : "Salin Kode"}</span>
            </button>
          </div>

          <pre className="p-5 sm:p-6 bg-[#0F1E17] text-[#DCF5E4] text-xs sm:text-[13px] font-mono leading-relaxed overflow-x-auto max-h-[560px]">
            <code>{codeMap[tab].code}</code>
          </pre>
        </section>
      </main>
    </div>
  );
}
