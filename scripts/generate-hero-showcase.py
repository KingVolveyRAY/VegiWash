"""
Generates the signature 3-Phone Fan Hero Showcase for VegiWash v2.0
in both Portrait (1080x1920 · 9:16 Instagram/TikTok) and Landscape (1920x1080 · 16:9).

Run with:
  uv run --with playwright python scripts/generate-hero-showcase.py
"""

import asyncio
import base64
import os
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
MASCOT_PATH = ROOT / "public" / "media" / "images" / "mascot" / "vegi-01-greet.png"
RAW_DIR = Path(r"C:\Users\HP\.gemini\antigravity\brain\b513979f-5ee2-4b41-9265-df8ffe71e816\scratch\showcase-raw")
OUT_PORT = ROOT / "public" / "media" / "images" / "showcase" / "portrait" / "00-VegiWash-Hero-Showcase-Portrait-IG-TikTok.png"
OUT_LAND = ROOT / "public" / "media" / "images" / "showcase" / "landscape" / "00-VegiWash-Hero-Showcase-Landscape.png"

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]


def find_chrome() -> str:
    for c in CHROME_CANDIDATES:
        if os.path.exists(c):
            return c
    raise RuntimeError("Chrome/Edge not found")


def b64(path: Path) -> str:
    return f"data:image/png;base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


FEATURES = [
    "Telemetri pH & Turbidity Live",
    "Otomasi 4 Tahap + Sinar UV-C",
    "Auto-Stop Kekeruhan > 50 NTU",
    "Navbar Menyusut & Tema Adaptif",
    "Inspeksi Kamera & LCD 20x4",
    "Next.js 15 · Neon · ESP32",
]

SHARED_STYLE = """
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=IBM+Plex+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
  color: #EAF7F0;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}
.font-display { font-family: 'Bricolage Grotesque', 'Segoe UI', system-ui, sans-serif; letter-spacing: -0.025em; }
.font-mono { font-family: 'IBM Plex Mono', Consolas, monospace; }

.stage {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at 84% 12%, rgba(88, 224, 198, 0.28) 0%, rgba(16, 78, 86, 0.24) 24%, transparent 52%),
    radial-gradient(circle at 18% 58%, rgba(18, 110, 67, 0.24) 0%, transparent 48%),
    radial-gradient(circle at 52% 88%, rgba(11, 107, 138, 0.22) 0%, transparent 50%),
    linear-gradient(165deg, #061318 0%, #0A1E24 44%, #08181D 76%, #050E12 100%);
}

/* Luminous droplet-moon orb in top right */
.luminous-orb {
  position: absolute;
  border-radius: 9999px;
  background: radial-gradient(circle at 38% 35%, #FFFFFF 0%, #DFFAF4 46%, #8EEAD2 82%, #43C6A8 100%);
  box-shadow: 0 0 65px 18px rgba(126, 238, 212, 0.34), 0 0 140px 44px rgba(24, 166, 138, 0.20);
  pointer-events: none;
}

/* App icon squircle */
.app-icon-box {
  border-radius: 28px;
  background: linear-gradient(145deg, rgba(22, 62, 54, 0.92), rgba(9, 25, 28, 0.95));
  border: 1.8px solid rgba(154, 245, 206, 0.38);
  box-shadow: 0 18px 42px -12px rgba(0, 0, 0, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.24);
  display: flex; align-items: center; justify-content: center;
}

.release-pill {
  display: inline-flex; align-items: center; gap: 10px;
  padding: 9px 20px; border-radius: 999px;
  background: rgba(16, 46, 44, 0.72);
  border: 1.5px solid rgba(111, 227, 164, 0.34);
  color: #C8F7DC;
  font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
  box-shadow: 0 8px 24px -8px rgba(0,0,0,0.45);
}
.release-dot {
  width: 9px; height: 9px; border-radius: 999px;
  background: #6FE3A4;
  box-shadow: 0 0 12px #6FE3A4;
}

.headline-grad {
  background: linear-gradient(92deg, #FFFFFF 0%, #A9F5CB 52%, #72E0F9 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

/* Realistic phone chassis */
.phone {
  position: relative;
  border-radius: 42px;
  padding: 10px;
  background: linear-gradient(155deg, rgba(164, 238, 212, 0.38), rgba(24, 52, 56, 0.88) 45%, rgba(12, 24, 28, 0.96));
  box-shadow: 0 38px 80px -20px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255,255,255,0.12);
}
.phone.hero-phone {
  background: linear-gradient(155deg, rgba(145, 248, 206, 0.65), rgba(50, 140, 128, 0.55) 45%, rgba(15, 36, 40, 0.96));
  box-shadow: 0 46px 95px -18px rgba(0, 0, 0, 0.88), 0 0 42px -12px rgba(111, 227, 164, 0.32);
}
.phone-inner {
  width: 100%; height: 100%;
  border-radius: 33px;
  overflow: hidden;
  display: flex; flex-direction: column;
}
.status-bar {
  height: 30px; padding: 0 18px;
  display: flex; align-items: center; justify-content: space-between;
  font-size: 11px; font-weight: 700; position: relative; flex-shrink: 0;
}
.island {
  position: absolute; top: 7px; left: 50%; transform: translateX(-50%);
  width: 72px; height: 16px; border-radius: 999px; background: #050D10;
}
.screen-body { flex: 1; overflow: hidden; }
.screen-body img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }

/* Frosted feature bars */
.feat-grid {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
}
.feat-bar {
  border-radius: 16px;
  background: rgba(19, 44, 52, 0.66);
  border: 1.4px solid rgba(140, 212, 204, 0.22);
  color: #EBF8F2;
  font-weight: 600;
  text-align: center;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.08);
}

/* Bottom footer bar */
.bottom-strip {
  border-radius: 22px;
  background: rgba(14, 34, 42, 0.78);
  border: 1.5px solid rgba(140, 212, 204, 0.24);
  display: flex; align-items: center; justify-content: space-between; gap: 18px;
  box-shadow: 0 16px 38px -14px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.08);
}
.cta-chip {
  border-radius: 16px;
  background: linear-gradient(135deg, #22C57B, #109E64);
  color: #032617;
  font-weight: 800;
  white-space: nowrap;
  box-shadow: 0 10px 26px -8px rgba(34, 197, 123, 0.55);
}
"""


def bg_decor_svg(w: int, h: int) -> str:
    return f"""
    <svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="position:absolute;inset:0;pointer-events:none;z-index:1;">
      <path d="M 0 {int(h*0.21)} Q {int(w*0.5)} {int(h*0.18)} {w} {int(h*0.23)}" fill="none" stroke="rgba(162,240,218,0.16)" stroke-width="1.6"/>
      <path d="M 0 {int(h*0.75)} Q {int(w*0.52)} {int(h*0.72)} {w} {int(h*0.76)}" fill="none" stroke="rgba(162,240,218,0.12)" stroke-width="1.4"/>
      <circle cx="{int(w*0.14)}" cy="{int(h*0.08)}" r="2" fill="rgba(220,255,244,0.65)"/>
      <circle cx="{int(w*0.28)}" cy="{int(h*0.12)}" r="1.5" fill="rgba(180,245,230,0.5)"/>
      <circle cx="{int(w*0.64)}" cy="{int(h*0.07)}" r="2" fill="rgba(220,255,244,0.6)"/>
      <circle cx="{int(w*0.73)}" cy="{int(h*0.16)}" r="1.6" fill="rgba(160,240,220,0.45)"/>
      <circle cx="{int(w*0.09)}" cy="{int(h*0.33)}" r="1.8" fill="rgba(180,245,230,0.4)"/>
      <circle cx="{int(w*0.91)}" cy="{int(h*0.31)}" r="2.2" fill="rgba(220,255,244,0.5)"/>
    </svg>
    """


def phone_card(img_b64: str, dark: bool, width: int, height: int, extra_class: str = "", extra_style: str = "") -> str:
    sb_bg = "#0B1410" if dark else "#F4FAF5"
    sb_fg = "#E6F4EA" if dark else "#0F291A"
    return f"""
    <div class="phone {extra_class}" style="width:{width}px;height:{height}px;{extra_style}">
      <div class="phone-inner" style="background:{sb_bg};">
        <div class="status-bar" style="background:{sb_bg};color:{sb_fg};">
          <span>09:41</span>
          <div class="island"></div>
          <span class="font-mono" style="font-size:10px;">5G</span>
        </div>
        <div class="screen-body">
          <img src="{img_b64}" />
        </div>
      </div>
    </div>
    """


def build_portrait_html(mascot_b64: str, left_shot: str, center_shot: str, right_shot: str) -> str:
    feat_html = "".join(f'<div class="feat-bar" style="padding:17px 14px;font-size:20px;">{f}</div>' for f in FEATURES)
    return f"""<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><style>{SHARED_STYLE}
body {{ width: 1080px; height: 1920px; }}
.stage {{
  width: 1080px; height: 1920px;
  padding: 175px 60px 145px 60px;
  display: flex; flex-direction: column; align-items: center; justify-content: space-between;
}}
</style></head>
<body>
<div class="stage">
  {bg_decor_svg(1080, 1920)}
  <div class="luminous-orb" style="width:118px;height:118px;top:96px;right:82px;"></div>

  <!-- Top Header -->
  <div style="position:relative;z-index:5;display:flex;flex-direction:column;align-items:center;text-align:center;gap:18px;width:100%;">
    <div class="app-icon-box" style="width:114px;height:114px;">
      <img src="{mascot_b64}" style="width:88px;height:88px;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,0.45));" />
    </div>

    <div class="release-pill" style="font-size:15px;">
      <span class="release-dot"></span>
      <span>RILIS BARU · v2.0 MATERIAL YOU IOT</span>
    </div>

    <h1 class="font-display" style="font-size:74px;font-weight:800;line-height:1.04;">
      <span style="display:block;color:#FFFFFF;">VegiWash v2.0</span>
      <span class="headline-grad" style="display:block;">Smart WashOps IoT</span>
    </h1>

    <p style="font-size:23px;line-height:1.5;color:#CBE3DC;max-width:880px;font-weight:500;">
      Sistem monitoring &amp; kontrol pencucian sayuran otomatis berbasis ESP32, Next.js, dan Neon Postgres. Pantau pH air, kekeruhan turbidity, sterilisasi UV-C, blower pengering, hingga inspeksi kebersihan dalam satu console adaptif.
    </p>
  </div>

  <!-- Signature 3-Phone Fan -->
  <div style="position:relative;z-index:6;width:100%;height:700px;display:flex;align-items:center;justify-content:center;">
    {phone_card(left_shot, False, 305, 610, "", "position:absolute;left:34px;top:52px;transform:rotate(-7.5deg);z-index:4;")}
    {phone_card(right_shot, True, 305, 610, "", "position:absolute;right:34px;top:52px;transform:rotate(7.5deg);z-index:4;")}
    {phone_card(center_shot, True, 338, 676, "hero-phone", "position:relative;z-index:10;")}
  </div>

  <!-- 2x3 Feature Grid + Bottom Strip -->
  <div style="position:relative;z-index:6;width:100%;display:flex;flex-direction:column;gap:20px;">
    <div class="feat-grid" style="gap:14px;">
      {feat_html}
    </div>

    <div class="bottom-strip" style="padding:20px 26px;">
      <div>
        <div style="font-size:21px;font-weight:800;color:#FFFFFF;">Next.js Full-Stack · ESP32 &amp; PWA</div>
        <div class="font-mono" style="font-size:17px;color:#9FC5BD;margin-top:4px;">github.com/KingVolveyRAY/VegiWash</div>
      </div>
      <div class="cta-chip" style="padding:14px 26px;font-size:19px;">Open Source · Vercel</div>
    </div>
  </div>
</div>
</body></html>"""


def build_landscape_html(mascot_b64: str, left_shot: str, center_shot: str, right_shot: str) -> str:
    feat_html = "".join(f'<div class="feat-bar" style="padding:14px 14px;font-size:17px;">{f}</div>' for f in FEATURES)
    return f"""<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><style>{SHARED_STYLE}
body {{ width: 1920px; height: 1080px; }}
.stage {{
  width: 1920px; height: 1080px;
  padding: 64px 82px;
  display: flex; align-items: center; justify-content: space-between; gap: 56px;
}}
</style></head>
<body>
<div class="stage">
  {bg_decor_svg(1920, 1080)}
  <div class="luminous-orb" style="width:128px;height:128px;top:64px;right:74px;"></div>

  <!-- Left Editorial Column -->
  <div style="position:relative;z-index:6;width:820px;display:flex;flex-direction:column;gap:22px;">
    <div style="display:flex;align-items:center;gap:18px;">
      <div class="app-icon-box" style="width:86px;height:86px;border-radius:22px;">
        <img src="{mascot_b64}" style="width:66px;height:66px;object-fit:contain;" />
      </div>
      <div class="release-pill" style="font-size:14px;">
        <span class="release-dot"></span>
        <span>RILIS BARU · v2.0 MATERIAL YOU IOT</span>
      </div>
    </div>

    <h1 class="font-display" style="font-size:74px;font-weight:800;line-height:1.03;">
      <span style="display:block;color:#FFFFFF;">VegiWash v2.0</span>
      <span class="headline-grad" style="display:block;">Smart WashOps IoT</span>
    </h1>

    <p style="font-size:21px;line-height:1.54;color:#CBE3DC;max-width:780px;font-weight:500;">
      Sistem monitoring &amp; kontrol pencucian sayuran otomatis berbasis ESP32, Next.js, dan Neon Postgres. Pantau pH air, kekeruhan turbidity, sterilisasi UV&#8209;C, blower pengering, hingga inspeksi kebersihan dalam satu console adaptif.
    </p>

    <div class="feat-grid" style="gap:12px;margin-top:4px;">
      {feat_html}
    </div>

    <div class="bottom-strip" style="padding:18px 24px;margin-top:4px;">
      <div>
        <div style="font-size:19px;font-weight:800;color:#FFFFFF;">Next.js Full-Stack · ESP32 &amp; PWA</div>
        <div class="font-mono" style="font-size:15px;color:#9FC5BD;margin-top:3px;">github.com/KingVolveyRAY/VegiWash</div>
      </div>
      <div class="cta-chip" style="padding:12px 24px;font-size:17px;">Open Source · Vercel</div>
    </div>
  </div>

  <!-- Right 3-Phone Fan Showcase -->
  <div style="position:relative;z-index:6;flex:1;height:780px;display:flex;align-items:center;justify-content:center;">
    {phone_card(left_shot, False, 300, 600, "", "position:absolute;left:18px;top:98px;transform:rotate(-8deg);z-index:4;")}
    {phone_card(right_shot, True, 300, 600, "", "position:absolute;right:18px;top:98px;transform:rotate(8deg);z-index:4;")}
    {phone_card(center_shot, True, 344, 688, "hero-phone", "position:relative;z-index:10;margin-top:24px;")}
  </div>
</div>
</body></html>"""


async def main():
    mascot = b64(MASCOT_PATH)
    left_shot = b64(RAW_DIR / "mob-home-light.png")
    center_shot = b64(RAW_DIR / "mob-dash-dark.png")
    right_shot = b64(RAW_DIR / "mob-arduino-dark.png")

    OUT_PORT.parent.mkdir(parents=True, exist_ok=True)
    OUT_LAND.parent.mkdir(parents=True, exist_ok=True)

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=find_chrome(), headless=True)
        try:
            # Render Portrait (1080x1920)
            p1 = await browser.new_page(viewport={"width": 1080, "height": 1920, "device_scale_factor": 1})
            await p1.set_content(build_portrait_html(mascot, left_shot, center_shot, right_shot), wait_until="networkidle")
            await p1.evaluate("() => document.fonts.ready")
            await p1.wait_for_timeout(250)
            await p1.screenshot(path=str(OUT_PORT), type="png")
            await p1.close()
            print(f"Saved Portrait -> {OUT_PORT.relative_to(ROOT)} ({OUT_PORT.stat().st_size // 1024} KB)")

            # Render Landscape (1920x1080)
            p2 = await browser.new_page(viewport={"width": 1920, "height": 1080, "device_scale_factor": 1})
            await p2.set_content(build_landscape_html(mascot, left_shot, center_shot, right_shot), wait_until="networkidle")
            await p2.evaluate("() => document.fonts.ready")
            await p2.wait_for_timeout(250)
            await p2.screenshot(path=str(OUT_LAND), type="png")
            await p2.close()
            print(f"Saved Landscape -> {OUT_LAND.relative_to(ROOT)} ({OUT_LAND.stat().st_size // 1024} KB)")
        finally:
            await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
