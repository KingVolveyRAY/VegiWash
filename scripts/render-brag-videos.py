"""
VegiWash Brag Video Producer
Renders 3 polished 1280x720 @ 30fps launch videos featuring mascot Vegi,
natural Indonesian neural narration (edge-tts id-ID-GadisNeural),
bundled Brag music beds + SFX cues, deterministic HTML5/CSS/SVG motion frames
driven by system Chrome via Playwright CDP, and poster frame baked as frame 0.

Run via ephemeral uv environment (zero system/project pollution):
  uv run --with edge-tts --with playwright --with imageio-ffmpeg --with pillow python scripts/render-brag-videos.py
"""

import asyncio
import base64
import json
import math
import os
import shutil
import struct
import subprocess
import sys
import wave
from pathlib import Path

import edge_tts
import imageio_ffmpeg
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
BRAG_ASSETS = Path(r"C:\Users\HP\.gemini\config\skills\brag\assets")
MASCOT_DIR = ROOT / "public" / "media" / "images" / "mascot"
PUBLIC_VIDEOS = ROOT / "public" / "media" / "videos"
PUBLIC_THUMBS = ROOT / "public" / "media" / "images" / "thumbnails"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]

VOICE = "id-ID-GadisNeural"
FPS = 30
WIDTH = 1280
HEIGHT = 720


def find_chrome() -> str:
    for p in CHROME_CANDIDATES:
        if os.path.exists(p):
            return p
    raise RuntimeError("System Chrome or Edge executable not found.")


def b64_file(path: Path) -> str:
    data = path.read_bytes()
    ext = path.suffix.lower().lstrip(".")
    mime = "image/png" if ext == "png" else "image/jpeg"
    return f"data:{mime};base64,{base64.b64encode(data).decode('ascii')}"


VIDEOS = [
    {
        "slug": "Part-1-Intro-VegiWash",
        "public_name": "Part-1-Intro-VegiWash",
        "title": "Part 1: Kenalan dengan VegiWash",
        "music": BRAG_ASSETS / "music" / "happy-beats-business-moves-vol-1-by-ende-dot-app.mp3",
        "poster_frac": 0.87,
        "scenes": [
            {
                "id": "v1_hook",
                "mascot": "greet",
                "voice": "Hai! Aku Vegi. Masih ribet mantau mesin cuci sayur satu per satu?",
                "sfx": BRAG_ASSETS / "sfx" / "interface" / "drop_001.ogg",
                "caption": "Kenalan sama Vegi, asisten pintar VegiWash!",
            },
            {
                "id": "v1_reveal",
                "mascot": "monitor",
                "voice": "Kenalin nih, VegiWash! Tampilan Material You-nya segar, hidup, dan nyaman di laptop maupun HP.",
                "sfx": BRAG_ASSETS / "sfx" / "impact" / "impactSoft_medium_001.ogg",
                "caption": "Material You Adaptif · Responsif Desktop & Mobile",
            },
            {
                "id": "v1_telemetry",
                "mascot": "monitor",
                "voice": "Dari satu layar aja, pH air, kekeruhan turbidity, sampai motor langsung kelihatan real-time. Mau mode terang atau gelap? Tinggal klik!",
                "sfx": BRAG_ASSETS / "sfx" / "interface" / "click_002.ogg",
                "caption": "Telemetri Real-Time · Mode Terang & Gelap",
            },
            {
                "id": "v1_outro",
                "mascot": "harvest",
                "voice": "Yuk pantau cucian sayuranmu lebih santai bareng VegiWash!",
                "sfx": BRAG_ASSETS / "sfx" / "impact" / "impactBell_heavy_000.ogg",
                "caption": "VegiWash · WashOps IoT",
            },
        ],
    },
    {
        "slug": "Part-2-Pipeline-4-Tahap-Otomasi",
        "public_name": "Part-2-Pipeline-4-Tahap-Otomasi",
        "title": "Part 2: Alur 4 Tahap Otomasi",
        "music": BRAG_ASSETS / "music" / "happy-beats-business-moves-vol-10-by-ende-dot-app.mp3",
        "poster_frac": 0.86,
        "scenes": [
            {
                "id": "v2_hook",
                "mascot": "greet",
                "voice": "Nyuci sayur gak cukup cuma dibilas lho! Lihat nih alur otomatis di VegiWash.",
                "sfx": BRAG_ASSETS / "sfx" / "interface" / "drop_001.ogg",
                "caption": "4 Tahap Otomasi Pencucian Sayuran",
            },
            {
                "id": "v2_wash",
                "mascot": "monitor",
                "voice": "Pertama, motor DC dan nozzle nyuci aktif. Kalau air mulai keruh lewat batas, Auto Mode langsung matiin mesin biar aman.",
                "sfx": BRAG_ASSETS / "sfx" / "impact" / "impactSoft_medium_001.ogg",
                "caption": "Tahap 1: Pencucian & Proteksi Auto-Stop Turbidity",
            },
            {
                "id": "v2_uv_dry",
                "mascot": "monitor",
                "voice": "Lanjut servo dorong ke konveyor buat sterilisasi sinar UV-C, lalu blower langsung ngeringin daunnya pelan-pelan.",
                "sfx": BRAG_ASSETS / "sfx" / "interface" / "switch_002.ogg",
                "caption": "Tahap 2 & 3: Sterilisasi UV-C + Pengeringan Blower",
            },
            {
                "id": "v2_done",
                "mascot": "harvest",
                "voice": "Beres! Sayur bersih, segar, dan siap dikemas rapi bareng VegiWash!",
                "sfx": BRAG_ASSETS / "sfx" / "impact" / "impactBell_heavy_000.ogg",
                "caption": "Tahap 4: Siap Kemas · Data Tersimpan ke Neon",
            },
        ],
    },
    {
        "slug": "Part-3-ESP32-LCD-Inspeksi-Visual",
        "public_name": "Part-3-ESP32-LCD-Inspeksi-Visual",
        "title": "Part 3: ESP32, LCD & Inspeksi Visual",
        "music": BRAG_ASSETS / "music" / "happy-beats-business-moves-vol-12-by-ende-dot-app.mp3",
        "poster_frac": 0.86,
        "scenes": [
            {
                "id": "v3_hook",
                "mascot": "greet",
                "voice": "Punya mesin ESP32 sendiri di workshop atau pabrik? VegiWash udah siap nyambung!",
                "sfx": BRAG_ASSETS / "sfx" / "interface" / "drop_001.ogg",
                "caption": "Integrasi Langsung ESP32 & REST API",
            },
            {
                "id": "v3_firmware",
                "mascot": "monitor",
                "voice": "Tinggal salin kode firmware dan token JWT dari webnya. Semua data sensor langsung masuk aman ke database Neon Postgres.",
                "sfx": BRAG_ASSETS / "sfx" / "interface" / "click_002.ogg",
                "caption": "Firmware ESP32 + Neon PostgreSQL Serverless",
            },
            {
                "id": "v3_qc_lcd",
                "mascot": "monitor",
                "voice": "Kamu juga bisa foto sayurnya buat cek skor kebersihan otomatis, dan ringkasannya langsung nongol di layar LCD dua puluh kali empat.",
                "sfx": BRAG_ASSETS / "sfx" / "impact" / "impactSoft_medium_001.ogg",
                "caption": "Inspeksi Kamera Gemini Vision & Output LCD 20x4",
            },
            {
                "id": "v3_outro",
                "mascot": "harvest",
                "voice": "Canggih, rapi, dan siap deploy instan di Vercel. Cobain VegiWash sekarang ya!",
                "sfx": BRAG_ASSETS / "sfx" / "impact" / "impactBell_heavy_000.ogg",
                "caption": "Next.js · Neon Postgres · Vercel Ready",
            },
        ],
    },
]


async def synth_voice_clip(text: str, out_mp3: Path, out_wav: Path) -> tuple[float, list[float]]:
    communicate = edge_tts.Communicate(text=text, voice=VOICE, rate="+4%", pitch="+2Hz")
    await communicate.save(str(out_mp3))
    # Convert to mono 24kHz WAV so we can compute exact duration & per-frame speaking RMS envelope
    subprocess.run(
        [FFMPEG, "-y", "-i", str(out_mp3), "-ac", "1", "-ar", "24000", str(out_wav)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    with wave.open(str(out_wav), "rb") as wf:
        sr = wf.getframerate()
        nframes = wf.getnframes()
        raw = wf.readframes(nframes)
        samples = struct.unpack(f"<{nframes}h", raw)
    duration = nframes / float(sr)
    # Build 30fps normalized RMS envelope so Vegi visibly bounces while speaking!
    step = max(1, int(sr / FPS))
    env = []
    for i in range(0, len(samples), step):
        chunk = samples[i : i + step]
        if not chunk:
            continue
        rms = math.sqrt(sum(s * s for s in chunk) / len(chunk)) / 10000.0
        env.append(round(min(1.0, rms), 3))
    return duration, env


def build_stage_html(video_cfg: dict, timeline: list[dict], total_duration: float, mascots: dict[str, str]) -> str:
    payload = {
        "slug": video_cfg["slug"],
        "title": video_cfg["title"],
        "totalDuration": total_duration,
        "scenes": timeline,
    }
    payload_json = json.dumps(payload, ensure_ascii=False)
    mascots_json = json.dumps(mascots)

    return f"""<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<style>
  @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=IBM+Plex+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap');
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: {WIDTH}px; height: {HEIGHT}px; overflow: hidden;
    font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
    background: #F4FAF5; color: #0F291A;
  }}
  #stage {{
    position: relative; width: {WIDTH}px; height: {HEIGHT}px; overflow: hidden;
    transition: background-color 0.2s linear;
  }}
  .aura {{
    position: absolute; border-radius: 9999px; filter: blur(65px); pointer-events: none;
  }}
  .font-display {{ font-family: 'Bricolage Grotesque', 'Segoe UI', system-ui, sans-serif; letter-spacing: -0.025em; }}
  .font-mono {{ font-family: 'IBM Plex Mono', Consolas, monospace; font-variant-numeric: tabular-nums; }}
  .brand-pill {{
    position: absolute; top: 34px; left: 48px; z-index: 20;
    display: flex; align-items: center; gap: 12px;
    padding: 10px 20px; border-radius: 999px;
    background: rgba(255,255,255,0.88); border: 1.5px solid #C4DECB;
    box-shadow: 0 10px 26px -12px rgba(15,41,26,0.18);
  }}
  .brand-dot {{
    width: 14px; height: 14px; border-radius: 999px; background: #126E43;
    box-shadow: 0 0 0 5px #B9F3CE;
  }}
  .brand-pill span {{ font-weight: 800; font-size: 18px; color: #0F291A; }}
  .brand-pill small {{ font-weight: 600; font-size: 13px; color: #345441; }}
  .progress-wrap {{
    position: absolute; top: 44px; right: 48px; z-index: 20;
    width: 210px; height: 8px; border-radius: 999px; background: rgba(18,110,67,0.16); overflow: hidden;
  }}
  #progress-bar {{ height: 100%; width: 0%; background: linear-gradient(90deg, #0B6B8A, #126E43); border-radius: 999px; }}
  #scene-layer {{
    position: absolute; inset: 0; padding: 108px 56px 116px 56px;
    display: flex; align-items: center; justify-content: space-between; gap: 44px;
    z-index: 10;
  }}
  .mascot-col {{
    width: 390px; display: flex; flex-direction: column; align-items: center; justify-content: center;
    position: relative; shrink: 0;
  }}
  #mascot-glow {{
    position: absolute; width: 310px; height: 310px; border-radius: 999px;
    background: radial-gradient(circle, rgba(108,216,247,0.45) 0%, rgba(18,110,67,0.18) 55%, transparent 74%);
    filter: blur(20px);
  }}
  #mascot-img {{
    position: relative; width: 340px; height: 340px; object-fit: contain;
    filter: drop-shadow(0 20px 28px rgba(11,107,138,0.22));
    transform-origin: center 80%;
  }}
  .content-col {{
    flex: 1; display: flex; flex-direction: column; gap: 22px; min-width: 0;
  }}
  .tag-chip {{
    display: inline-flex; align-self: flex-start; align-items: center; gap: 8px;
    padding: 8px 16px; border-radius: 12px;
    background: #B9F3CE; color: #06381F; font-weight: 700; font-size: 15px;
  }}
  .headline {{
    font-size: 52px; font-weight: 800; line-height: 1.07; color: #0F291A;
  }}
  .word-wrap {{ display: inline-block; overflow: hidden; margin-right: 12px; vertical-align: bottom; }}
  .word-in {{ display: inline-block; }}
  .card {{
    background: #FFFFFF; border: 1.5px solid #C4DECB; border-radius: 26px;
    padding: 24px 28px; box-shadow: 0 18px 40px -24px rgba(15,41,26,0.22);
  }}
  .grid-3 {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }}
  .grid-4 {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }}
  .metric-box {{
    background: #EBF5ED; border: 1.5px solid #C4DECB; border-radius: 20px; padding: 18px;
  }}
  .metric-label {{ font-size: 13px; font-weight: 700; color: #345441; margin-bottom: 6px; }}
  .metric-val {{ font-size: 32px; font-weight: 700; color: #0F291A; }}
  .caption-bar {{
    position: absolute; bottom: 30px; left: 56px; right: 56px; z-index: 25;
    display: flex; align-items: center; justify-content: space-between; gap: 20px;
    padding: 15px 26px; border-radius: 20px;
    background: rgba(15, 41, 26, 0.92); color: #E6F4EA;
    border: 1.5px solid rgba(111, 227, 164, 0.35);
    box-shadow: 0 16px 36px -14px rgba(0,0,0,0.35);
  }}
  #caption-text {{ font-size: 20px; font-weight: 700; letter-spacing: -0.01em; }}
  .voice-wave {{ display: flex; align-items: center; gap: 4px; height: 24px; }}
  .vbar {{ width: 4px; border-radius: 99px; background: #6FE3A4; }}
  .lcd-box {{
    background: #0F291A; color: #B9F3CE; border-radius: 18px; padding: 18px 22px;
    border: 2px solid #2A5B40; font-size: 18px; line-height: 1.55;
  }}
  .code-box {{
    background: #0D1B14; color: #C9F5D9; border-radius: 18px; padding: 18px 22px;
    border: 1.5px solid #284437; font-size: 15px; line-height: 1.55; white-space: pre;
  }}
  .dark-mode {{ background: #0B1410 !important; color: #E6F4EA !important; }}
  .dark-mode .headline {{ color: #E6F4EA !important; }}
  .dark-mode .card {{ background: #14231C !important; border-color: #284437 !important; color: #E6F4EA !important; }}
  .dark-mode .metric-box {{ background: #101D17 !important; border-color: #284437 !important; }}
  .dark-mode .metric-label {{ color: #A2C4B0 !important; }}
  .dark-mode .metric-val {{ color: #6FE3A4 !important; }}
  .dark-mode .brand-pill {{ background: rgba(20,35,28,0.9) !important; border-color: #284437 !important; }}
  .dark-mode .brand-pill span {{ color: #E6F4EA !important; }}
  .dark-mode .brand-pill small {{ color: #A2C4B0 !important; }}
</style>
</head>
<body>
<div id="stage">
  <div id="aura1" class="aura" style="width:520px;height:520px;top:-140px;right:-80px;background:radial-gradient(circle,#B9F3CE,#C5EEFA 55%,transparent 72%);opacity:0.65;"></div>
  <div id="aura2" class="aura" style="width:420px;height:420px;bottom:-120px;left:-90px;background:radial-gradient(circle,#C5EEFA,transparent 72%);opacity:0.55;"></div>

  <div class="brand-pill">
    <div class="brand-dot"></div>
    <span>VegiWash</span>
    <small>· WashOps IoT</small>
  </div>

  <div class="progress-wrap"><div id="progress-bar"></div></div>

  <div id="scene-layer">
    <div class="mascot-col">
      <div id="mascot-glow"></div>
      <img id="mascot-img" alt="Vegi" />
    </div>
    <div id="content-col" class="content-col"></div>
  </div>

  <div class="caption-bar">
    <div id="caption-text"></div>
    <div class="voice-wave" id="voice-wave">
      <div class="vbar" style="height:8px"></div>
      <div class="vbar" style="height:14px"></div>
      <div class="vbar" style="height:20px"></div>
      <div class="vbar" style="height:12px"></div>
      <div class="vbar" style="height:16px"></div>
    </div>
  </div>
</div>

<script>
const CFG = {payload_json};
const MASCOTS = {mascots_json};

function clamp01(x) {{ return Math.max(0, Math.min(1, x)); }}
function easeOutCubic(x) {{ x = clamp01(x); return 1 - Math.pow(1 - x, 3); }}
function easeOutBack(x) {{
  x = clamp01(x);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}}

function wordsHTML(text, lt, accentIdx) {{
  const words = text.split(' ');
  return words.map((w, i) => {{
    const p = easeOutCubic((lt - i * 0.055) / 0.34);
    const y = (1 - p) * 115;
    const color = i === accentIdx ? 'color:#126E43;' : '';
    return `<span class="word-wrap"><span class="word-in" style="transform:translateY(${{y.toFixed(1)}}%);opacity:${{p.toFixed(2)}};${{color}}">${{w}}</span></span>`;
  }}).join('');
}}

function gaugeSVG(val, maxVal, color, label, unit) {{
  const pct = clamp01(val / maxVal);
  const cx = 80, cy = 76, r = 56;
  const pt = (p, rr=r) => {{
    const deg = -120 + p * 240;
    const rad = (deg - 90) * Math.PI / 180;
    return [cx + rr * Math.cos(rad), cy + rr * Math.sin(rad)];
  }};
  const arc = (toP) => {{
    let d = '';
    for (let i = 0; i <= 40; i++) {{
      const [x, y] = pt(toP * (i / 40));
      d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1) + ' ';
    }}
    return d;
  }};
  const [nx, ny] = pt(pct, r * 0.76);
  return `
    <div class="metric-box" style="text-align:center;padding:14px 12px;">
      <div class="metric-label">${{label}}</div>
      <svg width="160" height="96" viewBox="0 0 160 96">
        <path d="${{arc(1)}}" fill="none" stroke="rgba(18,110,67,0.16)" stroke-width="10" stroke-linecap="round"/>
        <path d="${{arc(pct)}}" fill="none" stroke="${{color}}" stroke-width="10" stroke-linecap="round"/>
        <line x1="${{cx}}" y1="${{cy}}" x2="${{nx.toFixed(1)}}" y2="${{ny.toFixed(1)}}" stroke="${{color}}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="${{cx}}" cy="${{cy}}" r="6" fill="${{color}}"/>
      </svg>
      <div class="font-mono metric-val" style="font-size:28px;margin-top:-10px;">${{val.toFixed(maxVal <= 14 ? 2 : 1)}}</div>
      <div style="font-size:12px;font-weight:700;opacity:0.7;">${{unit}}</div>
    </div>
  `;
}}

function renderSceneContent(scene, lt, dur) {{
  const id = scene.id;
  const pCard = easeOutCubic((lt - 0.25) / 0.45);
  const cardStyle = `transform:translateY(${{((1 - pCard) * 26).toFixed(1)}}px);opacity:${{pCard.toFixed(2)}};`;

  if (id === 'v1_hook') {{
    return `
      <div class="tag-chip">Halo dari Maskot Vegi · VegiWash v2.0</div>
      <div class="font-display headline">${{wordsHTML('Pantau Mesin Cuci Sayur Lebih Santai.', lt, 4)}}</div>
      <div class="card" style="${{cardStyle}}">
        <div style="font-size:18px;font-weight:600;color:#345441;line-height:1.5;">
          Kontrol pH air, kekeruhan turbidity, motor DC, konveyor UV-C, sampai blower dalam satu ruang kendali IoT.
        </div>
      </div>
    `;
  }}

  if (id === 'v1_reveal') {{
    return `
      <div class="tag-chip" style="background:#C5EEFA;color:#043345;">Material You Expressive · Next.js + Neon</div>
      <div class="font-display headline" style="font-size:46px;">${{wordsHTML('Desain Hidup, Adaptif di Laptop & HP.', lt, 1)}}</div>
      <div class="card" style="${{cardStyle}}">
        <div class="grid-3">
          <div class="metric-box"><div class="metric-label">Navbar Adaptif</div><div class="font-display" style="font-size:20px;font-weight:800;color:#126E43;">Shrinking Pill</div></div>
          <div class="metric-box"><div class="metric-label">Animasi Halus</div><div class="font-display" style="font-size:20px;font-weight:800;color:#0B6B8A;">GSAP + Lenis</div></div>
          <div class="metric-box"><div class="metric-label">Database Cloud</div><div class="font-display" style="font-size:20px;font-weight:800;color:#9A5706;">Neon Postgres</div></div>
        </div>
      </div>
    `;
  }}

  if (id === 'v1_telemetry') {{
    const ph = 7.05 + 0.16 * Math.sin(lt * 1.4);
    const ntu = 19.5 - 5.2 * clamp01(lt / dur);
    const motor = Math.round(50 + 20 * clamp01(lt / 2.0));
    const isDark = lt > dur * 0.52;
    return `
      <div class="tag-chip" style="${{isDark ? 'background:#0D5231;color:#C0F7D4;' : ''}}">
        ${{isDark ? 'Mode Gelap Material You Aktif' : 'Telemetri Langsung · Mode Terang'}}
      </div>
      <div class="font-display headline" style="font-size:44px;">${{wordsHTML('Sensor Real-Time & Tema Adaptif.', lt, 1)}}</div>
      <div class="grid-3" style="${{cardStyle}}">
        ${{gaugeSVG(ph, 14, isDark ? '#6CD8F7' : '#0B6B8A', 'Kadar pH Air', 'pH')}}
        ${{gaugeSVG(ntu, 100, isDark ? '#FFBD59' : '#9A5706', 'Kekeruhan', 'NTU')}}
        ${{gaugeSVG(motor, 100, isDark ? '#6FE3A4' : '#126E43', 'Motor DC', '% PWM')}}
      </div>
    `;
  }}

  if (id === 'v1_outro' || id === 'v2_done' || id === 'v3_outro') {{
    const headlineTxt = id === 'v1_outro'
      ? 'Sayuran Bersih, Kendali Lebih Santai.'
      : id === 'v2_done'
      ? 'Sayur Segar, Siap Kemas Rapi!'
      : 'Siap Deploy Instan di Vercel & Neon.';
    const subTxt = id === 'v3_outro'
      ? 'Next.js App Router · Neon PostgreSQL · Firmware ESP32 · PWA Push'
      : 'VegiWash · WashOps IoT Console';
    return `
      <div class="tag-chip">VegiWash v2.0 · WashOps IoT</div>
      <div class="font-display headline" style="font-size:54px;">${{wordsHTML(headlineTxt, lt, 1)}}</div>
      <div class="card" style="${{cardStyle}}display:flex;align-items:center;justify-content:space-between;gap:20px;">
        <div>
          <div class="font-display" style="font-size:24px;font-weight:800;color:#126E43;">github.com/KingVolveyRAY/VegiWash</div>
          <div style="font-size:15px;color:#345441;margin-top:4px;font-weight:600;">${{subTxt}}</div>
        </div>
        <div style="padding:14px 26px;border-radius:999px;background:#126E43;color:#FFFFFF;font-weight:800;font-size:16px;">Buka Console</div>
      </div>
    `;
  }}

  if (id === 'v2_hook') {{
    return `
      <div class="tag-chip" style="background:#C5EEFA;color:#043345;">Pipeline Otomasi Terpadu</div>
      <div class="font-display headline">${{wordsHTML('4 Tahap Cerdas Pencucian Sayuran.', lt, 0)}}</div>
      <div class="grid-4" style="${{cardStyle}}">
        ${{['1. Cuci', '2. UV-C', '3. Blower', '4. Kemas'].map((t, idx) => {{
          const s = easeOutBack((lt - 0.35 - idx * 0.14) / 0.35);
          return `<div class="metric-box" style="text-align:center;transform:scale(${{s.toFixed(2)}});"><div class="font-display" style="font-size:20px;font-weight:800;color:#126E43;">${{t}}</div></div>`;
        }}).join('')}}
      </div>
    `;
  }}

  if (id === 'v2_wash') {{
    const spike = lt > dur * 0.45;
    const ntu = spike ? 54.8 : 22.4 + lt * 5;
    return `
      <div class="tag-chip" style="${{spike ? 'background:#FEE2E2;color:#7F1D1D;' : ''}}">
        ${{spike ? 'AUTO-STOP AKTIF · Turbidity > 50 NTU' : 'Tahap 1 · Motor DC 65% + Nozzle Aktif'}}
      </div>
      <div class="font-display headline" style="font-size:44px;">${{wordsHTML('Bilas Aktif dengan Proteksi Auto-Stop.', lt, 3)}}</div>
      <div class="card" style="${{cardStyle}}">
        <div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:10px;">
          <span>Sensor Kekeruhan Air (Ambang 50 NTU)</span>
          <span class="font-mono" style="color:${{spike ? '#B91C1C' : '#0B6B8A'}};">${{ntu.toFixed(1)}} NTU</span>
        </div>
        <div style="height:18px;border-radius:999px;background:#E0EFE4;overflow:hidden;">
          <div style="height:100%;width:${{Math.min(100, ntu).toFixed(0)}}%;background:${{spike ? '#B91C1C' : '#0B6B8A'}};border-radius:999px;"></div>
        </div>
        <div style="margin-top:14px;font-size:15px;font-weight:600;color:#345441;">
          ${{spike ? 'Motor DC & Nozzle langsung berhenti aman untuk menjaga kebersihan air.' : 'Sensor membaca pH 7.18 dan mengawasi kejernihan air secara kontinu.'}}
        </div>
      </div>
    `;
  }}

  if (id === 'v2_uv_dry') {{
    const isDry = lt > dur * 0.5;
    return `
      <div class="tag-chip" style="background:${{isDry ? '#B9F3CE' : '#FFE3B8'}};color:${{isDry ? '#06381F' : '#3D2100'}};">
        ${{isDry ? 'Tahap 3 · Blower Pengering 80%' : 'Tahap 2 · Konveyor 60% + Sterilisasi UV-C'}}
      </div>
      <div class="font-display headline" style="font-size:44px;">${{wordsHTML('Sterilisasi UV-C Lanjut Pengeringan.', lt, 1)}}</div>
      <div class="card" style="${{cardStyle}}">
        <div class="grid-3">
          <div class="metric-box">
            <div class="metric-label">Servo SG90</div>
            <div class="font-mono metric-val" style="font-size:24px;color:#0B6B8A;">${{isDry ? '0 deg' : '120 deg'}}</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">Lampu UV-C</div>
            <div class="font-mono metric-val" style="font-size:24px;color:${{isDry ? '#345441' : '#9A5706'}};">${{isDry ? 'OFF' : 'AKTIF'}}</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">Blower PWM</div>
            <div class="font-mono metric-val" style="font-size:24px;color:${{isDry ? '#126E43' : '#345441'}};">${{isDry ? '80%' : '0%'}}</div>
          </div>
        </div>
      </div>
    `;
  }}

  if (id === 'v3_hook') {{
    return `
      <div class="tag-chip" style="background:#C5EEFA;color:#043345;">Hardware-Ready IoT Architecture</div>
      <div class="font-display headline">${{wordsHTML('Sambungkan ESP32 Anda dalam Hitungan Menit.', lt, 1)}}</div>
      <div class="card" style="${{cardStyle}}">
        <div class="grid-3">
          <div class="metric-box"><div class="metric-label">Endpoint Sensor</div><div class="font-mono" style="font-size:15px;font-weight:700;color:#126E43;">/api/sensors/ingest</div></div>
          <div class="metric-box"><div class="metric-label">Endpoint Kontrol</div><div class="font-mono" style="font-size:15px;font-weight:700;color:#0B6B8A;">/api/control</div></div>
          <div class="metric-box"><div class="metric-label">Output Layar</div><div class="font-mono" style="font-size:15px;font-weight:700;color:#9A5706;">LCD I2C 20x4</div></div>
        </div>
      </div>
    `;
  }}

  if (id === 'v3_firmware') {{
    return `
      <div class="tag-chip">Firmware Siap Flash · Neon PostgreSQL</div>
      <div class="font-display headline" style="font-size:44px;">${{wordsHTML('Salin Firmware & Token JWT Langsung.', lt, 1)}}</div>
      <div class="code-box font-mono" style="${{cardStyle}}">const char* SERVER_URL = "https://vegiwash.vercel.app/api";
http.addHeader("Authorization", "Bearer " + JWT_TOKEN);
postSensors(readPH(), readTurbidity(), motorSpeed);
// Tersimpan otomatis ke Neon Postgres -> sensor_readings</div>
    `;
  }}

  // v3_qc_lcd
  return `
    <div class="tag-chip" style="background:#B9F3CE;color:#06381F;">Gemini Vision QC + Layar LCD 20x4</div>
    <div class="font-display headline" style="font-size:42px;">${{wordsHTML('Skor Kebersihan Visual & Ringkasan LCD.', lt, 2)}}</div>
    <div style="${{cardStyle}}display:grid;grid-template-columns:1fr 1fr;gap:18px;">
      <div class="card" style="padding:20px;">
        <div style="font-size:13px;font-weight:700;color:#0B6B8A;">INSPEKSI KAMERA</div>
        <div class="font-mono" style="font-size:44px;font-weight:700;color:#126E43;margin:6px 0;">94<span style="font-size:22px;">/100</span></div>
        <div style="font-size:14px;color:#345441;font-weight:600;">Permukaan daun bersih, bebas residu tanah, siap dikemas.</div>
      </div>
      <div class="lcd-box font-mono">
        <div style="color:#6FE3A4;font-weight:700;">VegiWash - DONE</div>
        <div>pH:7.16  NTU:6.4</div>
        <div>Clean:94% T:48s</div>
        <div style="opacity:0.75;">ID:9a4f2c10</div>
      </div>
    </div>
  `;
}}

window.__setTime = function(t) {{
  const total = CFG.totalDuration;
  document.getElementById('progress-bar').style.width = `${{clamp01(t / total) * 100}}%`;

  let active = CFG.scenes[CFG.scenes.length - 1];
  for (const s of CFG.scenes) {{
    if (t >= s.start && t < s.end) {{ active = s; break; }}
  }}
  const lt = Math.max(0, t - active.start);
  const dur = active.end - active.start;

  // Toggle dark mode mid-scene in v1_telemetry to showcase adaptive Light/Dark Material You!
  const stage = document.getElementById('stage');
  const isDarkScene = active.id === 'v1_telemetry' && lt > dur * 0.52;
  stage.classList.toggle('dark-mode', isDarkScene);

  // Subtle ambient drift
  const a1 = document.getElementById('aura1');
  const a2 = document.getElementById('aura2');
  a1.style.transform = `translate(${{(Math.sin(t * 0.8) * 18).toFixed(1)}}px, ${{(Math.cos(t * 0.7) * 14).toFixed(1)}}px)`;
  a2.style.transform = `translate(${{(Math.cos(t * 0.6) * 16).toFixed(1)}}px, ${{(Math.sin(t * 0.9) * 14).toFixed(1)}}px)`;

  // Mascot speech-synced bounce + entrance spring
  const envIdx = Math.min(active.envelope.length - 1, Math.max(0, Math.floor(lt * {FPS})));
  const rms = active.envelope[envIdx] || 0;
  const pop = easeOutBack(lt / 0.42);
  const bobY = Math.sin(t * 4.0) * 6 - rms * 14;
  const tilt = Math.sin(t * 6.5) * (1.2 + rms * 4.5);
  const scaleY = 1 + rms * 0.045;
  const scaleX = 1 - rms * 0.025;
  const mascotEl = document.getElementById('mascot-img');
  if (mascotEl.dataset.mood !== active.mascot) {{
    mascotEl.src = MASCOTS[active.mascot];
    mascotEl.dataset.mood = active.mascot;
  }}
  mascotEl.style.transform = `translateY(${{bobY.toFixed(1)}}px) rotate(${{tilt.toFixed(2)}}deg) scale(${{(pop * scaleX).toFixed(3)}}, ${{(pop * scaleY).toFixed(3)}})`;

  // Voice wave indicator bars synced to live voice RMS
  const bars = document.querySelectorAll('#voice-wave .vbar');
  bars.forEach((b, idx) => {{
    const h = 6 + Math.round((rms * 18 + Math.abs(Math.sin(t * 9 + idx)) * 6));
    b.style.height = `${{Math.min(24, h)}}px`;
  }});

  document.getElementById('caption-text').textContent = active.caption;
  document.getElementById('content-col').innerHTML = renderSceneContent(active, lt, dur);
}};
</script>
</body>
</html>
"""


async def produce_video(video_cfg: dict, browser, mascots: dict[str, str]):
    out_dir = ROOT / "brag-output" / video_cfg["slug"]
    work_dir = out_dir / "work"
    work_dir.mkdir(parents=True, exist_ok=True)
    PUBLIC_VIDEOS.mkdir(parents=True, exist_ok=True)

    print(f"\n=== Producing {video_cfg['slug']} ({video_cfg['title']}) ===")

    # 1. Synthesize natural Indonesian voiceover per scene & measure exact timing
    timeline = []
    cursor = 0.0
    for idx, sc in enumerate(video_cfg["scenes"]):
        mp3_path = work_dir / f"voice_{idx}.mp3"
        wav_path = work_dir / f"voice_{idx}.wav"
        dur, env = await synth_voice_clip(sc["voice"], mp3_path, wav_path)
        pad_after = 0.65 if idx < len(video_cfg["scenes"]) - 1 else 1.25
        scene_dur = round(max(3.0, dur + pad_after), 2)
        timeline.append(
            {
                "id": sc["id"],
                "mascot": sc["mascot"],
                "caption": sc["caption"],
                "start": round(cursor, 2),
                "end": round(cursor + scene_dur, 2),
                "voice_wav": str(wav_path),
                "sfx": str(sc["sfx"]),
                "envelope": env,
            }
        )
        cursor += scene_dur
        print(f"  Scene {idx+1} [{sc['id']}]: voice={dur:.2f}s -> slot {timeline[-1]['start']}s..{timeline[-1]['end']}s")

    total_duration = round(cursor, 2)
    total_frames = int(round(total_duration * FPS))
    print(f"  Total duration: {total_duration:.2f}s ({total_frames} frames @ {FPS}fps)")

    # 2. Build deterministic HTML composition & save for transparency
    comp_dir = out_dir / "composition"
    comp_dir.mkdir(parents=True, exist_ok=True)
    html_path = comp_dir / "index.html"
    html_path.write_text(build_stage_html(video_cfg, timeline, total_duration, mascots), encoding="utf-8")

    # 3. Mix audio: Music bed (ducked 0.16) + per-scene Voiceover (1.05) + per-scene SFX (0.45)
    mixed_audio = work_dir / "mixed.m4a"
    inputs = ["-i", str(video_cfg["music"])]
    filter_parts = [
        f"[0:a]atrim=0:{total_duration:.2f},afade=t=in:st=0:d=0.6,afade=t=out:st={max(0, total_duration-1.2):.2f}:d=1.2,volume=0.16[bg]"
    ]
    mix_labels = ["[bg]"]
    inp_idx = 1

    for i, sc in enumerate(timeline):
        delay_ms = int(round(sc["start"] * 1000))
        inputs.extend(["-i", sc["voice_wav"]])
        filter_parts.append(
            f"[{inp_idx}:a]adelay={delay_ms}|{delay_ms},volume=1.15[v{i}]"
        )
        mix_labels.append(f"[v{i}]")
        inp_idx += 1

        if os.path.exists(sc["sfx"]):
            sfx_ms = max(0, delay_ms)
            inputs.extend(["-i", sc["sfx"]])
            filter_parts.append(
                f"[{inp_idx}:a]adelay={sfx_ms}|{sfx_ms},volume=0.40[s{i}]"
            )
            mix_labels.append(f"[s{i}]")
            inp_idx += 1

    filter_parts.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[aout]"
    )

    subprocess.run(
        [
            FFMPEG, "-y",
            *inputs,
            "-filter_complex", ";".join(filter_parts),
            "-map", "[aout]",
            "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
            str(mixed_audio),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    print("  Audio mixed (Indonesian voice + music bed + SFX).")

    # 4. Render frames via Playwright CDP straight into ffmpeg stdin (zero huge PNG bloat!)
    raw_mp4 = work_dir / "raw.mp4"
    page = await browser.new_page(viewport={"width": WIDTH, "height": HEIGHT, "device_scale_factor": 1})
    await page.goto(html_path.as_uri(), wait_until="networkidle")
    await page.evaluate("() => document.fonts.ready")
    cdp = await page.context.new_cdp_session(page)

    enc = subprocess.Popen(
        [
            FFMPEG, "-y",
            "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", str(FPS), "-i", "pipe:0",
            "-i", str(mixed_audio),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p",
            "-c:a", "copy", "-shortest", "-movflags", "+faststart",
            str(raw_mp4),
        ],
        stdin=subprocess.PIPE,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    for frame_i in range(total_frames):
        t = frame_i / float(FPS)
        await page.evaluate(f"window.__setTime({t:.4f})")
        shot = await cdp.send("Page.captureScreenshot", {"format": "jpeg", "quality": 92})
        enc.stdin.write(base64.b64decode(shot["data"]))

    enc.stdin.close()
    ret = enc.wait()
    await page.close()
    if ret != 0:
        raise RuntimeError(f"ffmpeg encode failed with exit code {ret}")
    print("  Video encoded cleanly.")

    # 5. Extract best settled poster frame (brag.jpg) & bake as frame 0 per Brag Step 4
    poster_t = round(total_duration * video_cfg["poster_frac"], 2)
    poster_jpg = out_dir / "brag.jpg"
    final_mp4 = out_dir / "brag.mp4"

    subprocess.run(
        [FFMPEG, "-y", "-ss", str(poster_t), "-i", str(raw_mp4), "-frames:v", "1", "-q:v", "2", str(poster_jpg)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    subprocess.run(
        [
            FFMPEG, "-y",
            "-i", str(raw_mp4),
            "-i", str(poster_jpg),
            "-filter_complex", "[0:v][1:v]overlay=0:0:enable='eq(n,0)'[v]",
            "-map", "[v]", "-map", "0:a:0",
            "-c:v", "libx264", "-crf", "21", "-preset", "medium", "-pix_fmt", "yuv420p",
            "-c:a", "copy", "-movflags", "+faststart",
            str(final_mp4),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    # Save deliverables directly to separated public/media/videos & public/media/images/thumbnails
    PUBLIC_THUMBS.mkdir(parents=True, exist_ok=True)
    pub_mp4 = PUBLIC_VIDEOS / f"{video_cfg['public_name']}.mp4"
    pub_jpg = PUBLIC_THUMBS / f"{video_cfg['public_name']}.jpg"
    shutil.copy2(final_mp4, pub_mp4)
    shutil.copy2(poster_jpg, pub_jpg)

    size_mb = pub_mp4.stat().st_size / (1024 * 1024)
    print(f"  DONE -> {pub_mp4.relative_to(ROOT)} ({size_mb:.2f} MB) + thumb -> {pub_jpg.relative_to(ROOT)}")


async def main():
    chrome_path = find_chrome()
    print(f"Using browser: {chrome_path}")
    print(f"Using ffmpeg:  {FFMPEG}")

    mascots = {
        "greet": b64_file(MASCOT_DIR / "vegi-01-greet.png"),
        "monitor": b64_file(MASCOT_DIR / "vegi-02-monitor.png"),
        "harvest": b64_file(MASCOT_DIR / "vegi-03-harvest.png"),
    }

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=chrome_path, headless=True)
        try:
            for cfg in VIDEOS:
                await produce_video(cfg, browser, mascots)
        finally:
            await browser.close()

    print("\nALL 3 VEGIWASH BRAG VIDEOS RENDERED SUCCESSFULLY!")


if __name__ == "__main__":
    asyncio.run(main())
