"""
VegiWash Showcase Image Producer (Landscape 1920x1080 + Portrait 1080x1920 for IG/TikTok)
1. Captures REAL high-DPI screenshots of the live running VegiWash app (Desktop & Mobile, Light & Dark).
2. Composes 4 Landscape (16:9) and 4 Portrait (9:16 IG/TikTok safe-zone) editorial showcase graphics
   combining the real screenshots, device frames, Material You botanical palette, and mascot Vegi.

Run with:
  uv run --with playwright python scripts/generate-showcase-images.py
"""

import asyncio
import base64
import os
import time
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
BASE = os.environ.get("SHOWCASE_BASE_URL", "http://127.0.0.1:3000")
MASCOT_DIR = ROOT / "public" / "media" / "images" / "mascot"
OUT_LAND = ROOT / "public" / "media" / "images" / "showcase" / "landscape"
OUT_PORT = ROOT / "public" / "media" / "images" / "showcase" / "portrait"
WORK_DIR = Path(r"C:\Users\HP\.gemini\antigravity\brain\b513979f-5ee2-4b41-9265-df8ffe71e816\scratch\showcase-raw")

OUT_LAND.mkdir(parents=True, exist_ok=True)
OUT_PORT.mkdir(parents=True, exist_ok=True)
WORK_DIR.mkdir(parents=True, exist_ok=True)

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]


def find_chrome() -> str:
    for c in CHROME_CANDIDATES:
        if os.path.exists(c):
            return c
    raise RuntimeError("Chrome/Edge not found")


def b64_png(path: Path) -> str:
    return f"data:image/png;base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


async def capture_live_app_shots(browser) -> dict[str, str]:
    """Capture authentic high-DPI screenshots from the live running Next.js app."""
    shots: dict[str, str] = {}
    qa_email = f"showcase-{int(time.time())}@vegiwash.test"

    # Desktop captures (1440x900 @2x)
    dctx = await browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
    dp = await dctx.new_page()

    await dp.goto(f"{BASE}/", wait_until="networkidle")
    await dp.wait_for_timeout(900)
    p = WORK_DIR / "desk-home-light.png"
    await dp.screenshot(path=str(p))
    shots["desk_home_light"] = b64_png(p)

    await dp.get_by_test_id("theme-toggle-btn").click()
    await dp.wait_for_timeout(450)
    p = WORK_DIR / "desk-home-dark.png"
    await dp.screenshot(path=str(p))
    shots["desk_home_dark"] = b64_png(p)
    await dp.get_by_test_id("theme-toggle-btn").click()
    await dp.wait_for_timeout(300)

    # Register temporary operator to capture live Dashboard + History + Arduino
    await dp.goto(f"{BASE}/register", wait_until="networkidle")
    await dp.get_by_test_id("register-name-input").fill("Rayhan Ops")
    await dp.get_by_test_id("register-email-input").fill(qa_email)
    await dp.get_by_test_id("register-password-input").fill("VegiWash2026!")
    await dp.get_by_test_id("register-submit-btn").click()
    await dp.wait_for_url("**/dashboard", timeout=12000)
    await dp.wait_for_selector('[data-testid="gauge-ph"]', timeout=12000)
    await dp.wait_for_timeout(800)

    # Start a live wash session so dashboard gauges & pipeline look genuinely active!
    await dp.get_by_test_id("start-session-btn").click()
    await dp.wait_for_selector('[data-testid="stop-session-btn"]', timeout=10000)
    await dp.wait_for_timeout(2800)  # let 2 telemetry ticks land for smooth sparkline

    p = WORK_DIR / "desk-dashboard-light.png"
    await dp.screenshot(path=str(p))
    shots["desk_dash_light"] = b64_png(p)

    # ESP32 Firmware page (swap localhost preview label to production domain for public marketing shots)
    await dp.goto(f"{BASE}/arduino", wait_until="networkidle")
    await dp.wait_for_timeout(500)
    await dp.evaluate("() => { document.body.innerHTML = document.body.innerHTML.replaceAll('http://127.0.0.1:3000', 'https://vegiwash.vercel.app'); }")
    await dp.wait_for_timeout(200)
    p = WORK_DIR / "desk-arduino-light.png"
    await dp.screenshot(path=str(p))
    shots["desk_arduino"] = b64_png(p)

    # Stop session so history also has a clean card for mobile capture
    await dp.goto(f"{BASE}/dashboard", wait_until="networkidle")
    await dp.wait_for_selector('[data-testid="stop-session-btn"]', timeout=10000)
    await dp.get_by_test_id("stop-session-btn").click()
    await dp.wait_for_selector('[data-testid="start-session-btn"]', timeout=10000)
    await dp.wait_for_timeout(500)

    # Extract cookies so mobile context is already logged in as same operator
    cookies = await dctx.cookies()
    await dctx.close()

    # Mobile captures (390x844 @2x)
    mctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    await mctx.add_cookies(cookies)
    mp = await mctx.new_page()

    await mp.goto(f"{BASE}/", wait_until="networkidle")
    await mp.wait_for_timeout(800)
    p = WORK_DIR / "mob-home-light.png"
    await mp.screenshot(path=str(p))
    shots["mob_home_light"] = b64_png(p)

    await mp.goto(f"{BASE}/dashboard", wait_until="networkidle")
    await mp.wait_for_selector('[data-testid="gauge-ph"]', timeout=12000)
    await mp.get_by_test_id("theme-toggle-btn").click()
    await mp.wait_for_timeout(500)
    await mp.evaluate("() => window.scrollTo(0, 310)")
    await mp.wait_for_timeout(450)
    p = WORK_DIR / "mob-dash-dark.png"
    await mp.screenshot(path=str(p))
    shots["mob_dash_dark"] = b64_png(p)
    await mp.get_by_test_id("theme-toggle-btn").click()
    await mp.wait_for_timeout(300)

    await mp.goto(f"{BASE}/history", wait_until="networkidle")
    await mp.wait_for_timeout(800)
    p = WORK_DIR / "mob-history-light.png"
    await mp.screenshot(path=str(p))
    shots["mob_history_light"] = b64_png(p)

    await mp.goto(f"{BASE}/arduino", wait_until="networkidle")
    await mp.get_by_test_id("theme-toggle-btn").click()
    await mp.wait_for_timeout(450)
    await mp.evaluate("() => { document.body.innerHTML = document.body.innerHTML.replaceAll('http://127.0.0.1:3000', 'https://vegiwash.vercel.app'); }")
    await mp.wait_for_timeout(200)
    p = WORK_DIR / "mob-arduino-dark.png"
    await mp.screenshot(path=str(p))
    shots["mob_arduino_dark"] = b64_png(p)

    await mctx.close()
    print(f"Captured all 8 live desktop/mobile screenshots (temp email: {qa_email})")
    shots["_qa_email"] = qa_email
    return shots


COMMON_CSS = """
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=IBM+Plex+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap');
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}
.font-display { font-family: 'Bricolage Grotesque', 'Segoe UI', system-ui, sans-serif; letter-spacing: -0.03em; }
.font-mono { font-family: 'IBM Plex Mono', Consolas, monospace; font-variant-numeric: tabular-nums; }
.canvas { position: relative; overflow: hidden; }
.aura { position: absolute; border-radius: 9999px; filter: blur(85px); pointer-events: none; }
.browser-frame {
  border-radius: 26px; overflow: hidden;
  border: 2px solid rgba(18,110,67,0.22);
  box-shadow: 0 38px 90px -26px rgba(15,41,26,0.34), 0 12px 28px -12px rgba(15,41,26,0.16);
  background: #FFFFFF;
}
.browser-frame.dark {
  border-color: rgba(111,227,164,0.28);
  box-shadow: 0 42px 96px -22px rgba(0,0,0,0.68);
  background: #101D17;
}
.browser-top {
  height: 36px; display: flex; align-items: center; gap: 8px; padding: 0 16px;
  background: #EBF5ED; border-bottom: 1px solid #C4DECB;
}
.browser-frame.dark .browser-top {
  background: #14231C; border-bottom-color: #284437;
}
.dot { width: 11px; height: 11px; border-radius: 999px; }
.url-pill {
  margin-left: 12px; padding: 4px 14px; border-radius: 999px; font-size: 12px; font-weight: 600;
  background: rgba(255,255,255,0.85); color: #345441;
}
.browser-frame.dark .url-pill { background: #0B1410; color: #A2C4B0; }
.phone-frame {
  border-radius: 52px; padding: 14px;
  background: linear-gradient(155deg, #1F352A, #0B1410);
  border: 3px solid rgba(111,227,164,0.36);
  box-shadow: 0 42px 92px -20px rgba(7,24,15,0.48);
}
.phone-screen {
  border-radius: 40px; overflow: hidden; position: relative; display: flex; flex-direction: column;
}
.phone-statusbar {
  height: 44px; padding: 0 24px; display: flex; align-items: center; justify-content: space-between;
  font-size: 13px; font-weight: 700; position: relative; flex-shrink: 0;
}
.phone-notch {
  position: absolute; top: 10px; left: 50%; transform: translateX(-50%);
  width: 108px; height: 24px; border-radius: 999px; background: #07100C;
}
.chip {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 10px 18px; border-radius: 14px; font-size: 16px; font-weight: 700;
}
"""


def landscape_html(
    *,
    dark: bool,
    tag: str,
    headline: str,
    accent: str,
    sub: str,
    badges: list[str],
    screenshot: str,
    url_label: str,
    mascot: str,
) -> str:
    bg = "#0B1410" if dark else "#F4FAF5"
    fg = "#E6F4EA" if dark else "#0F291A"
    muted = "#A2C4B0" if dark else "#345441"
    accent_c = "#6FE3A4" if dark else "#126E43"
    tag_bg = "#0D5231" if dark else "#B9F3CE"
    tag_fg = "#C0F7D4" if dark else "#06381F"
    badge_bg = "#14231C" if dark else "#FFFFFF"
    badge_bd = "#284437" if dark else "#C4DECB"
    headline_html = headline.replace(accent, f'<span style="color:{accent_c};">{accent}</span>', 1)

    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>{COMMON_CSS}
body {{ width:1920px; height:1080px; background:{bg}; color:{fg}; }}
.canvas {{ width:1920px; height:1080px; display:flex; align-items:center; justify-content:space-between; padding:74px 86px; gap:64px; }}
</style></head>
<body>
<div class="canvas">
  <div class="aura" style="width:760px;height:760px;top:-220px;right:-120px;background:radial-gradient(circle,{'#0D5231,#0A4E66' if dark else '#B9F3CE,#C5EEFA'},transparent 72%);opacity:{'0.55' if dark else '0.78'};"></div>
  <div class="aura" style="width:620px;height:620px;bottom:-220px;left:-140px;background:radial-gradient(circle,{'#0A4E66' if dark else '#C5EEFA'},transparent 72%);opacity:{'0.45' if dark else '0.68'};"></div>

  <div style="width:620px;position:relative;z-index:5;display:flex;flex-direction:column;gap:28px;">
    <div style="display:flex;align-items:center;gap:14px;">
      <div style="width:16px;height:16px;border-radius:999px;background:{accent_c};box-shadow:0 0 0 6px {tag_bg};"></div>
      <span class="font-display" style="font-size:24px;font-weight:800;">VegiWash</span>
      <span style="font-size:17px;color:{muted};font-weight:600;">· WashOps IoT</span>
    </div>

    <div class="chip" style="align-self:flex-start;background:{tag_bg};color:{tag_fg};">{tag}</div>

    <h1 class="font-display" style="font-size:66px;font-weight:800;line-height:1.05;">{headline_html}</h1>

    <p style="font-size:22px;line-height:1.55;color:{muted};font-weight:500;">{sub}</p>

    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:4px;">
      {"".join(f'<span class="font-mono" style="padding:10px 16px;border-radius:12px;background:{badge_bg};border:1.5px solid {badge_bd};font-size:15px;font-weight:600;color:{fg};">{b}</span>' for b in badges)}
    </div>

    <div style="display:flex;align-items:center;gap:18px;margin-top:8px;">
      <img src="{mascot}" style="width:142px;height:142px;object-fit:contain;filter:drop-shadow(0 14px 24px rgba(11,107,138,0.28));" />
      <div style="padding:16px 22px;border-radius:20px;background:{badge_bg};border:1.5px solid {badge_bd};font-size:16px;line-height:1.45;color:{muted};font-weight:600;">
        Ditemani maskot <strong style="color:{fg};">Vegi</strong> dengan 3 video panduan berbahasa Indonesia.
      </div>
    </div>
  </div>

  <div style="flex:1;position:relative;z-index:5;">
    <div class="browser-frame {'dark' if dark else ''}">
      <div class="browser-top">
        <div class="dot" style="background:#F87171;"></div>
        <div class="dot" style="background:#FBBF24;"></div>
        <div class="dot" style="background:#34D399;"></div>
        <div class="url-pill font-mono">{url_label}</div>
      </div>
      <img src="{screenshot}" style="display:block;width:100%;height:auto;" />
    </div>
  </div>
</div>
</body></html>"""


def portrait_html(
    *,
    dark: bool,
    slide_num: str,
    tag: str,
    headline: str,
    accent: str,
    sub: str,
    screenshot: str,
    mascot: str,
    footer_pills: list[str],
) -> str:
    """
    1080x1920 (9:16) Portrait Showcase designed for Instagram Story/Reels & TikTok Photo Mode.
    Respects platform safe zones: top >= 150px clear, bottom >= 220px clear of captions/buttons.
    """
    bg = "#0B1410" if dark else "#F4FAF5"
    fg = "#E6F4EA" if dark else "#0F291A"
    muted = "#A2C4B0" if dark else "#345441"
    accent_c = "#6FE3A4" if dark else "#126E43"
    tag_bg = "#0D5231" if dark else "#B9F3CE"
    tag_fg = "#C0F7D4" if dark else "#06381F"
    card_bg = "#14231C" if dark else "#FFFFFF"
    card_bd = "#284437" if dark else "#C4DECB"
    headline_html = headline.replace(accent, f'<span style="color:{accent_c};">{accent}</span>', 1)

    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>{COMMON_CSS}
body {{ width:1080px; height:1920px; background:{bg}; color:{fg}; }}
.canvas {{
  width:1080px; height:1920px;
  padding:155px 76px 215px 76px;
  display:flex; flex-direction:column; justify-content:space-between; align-items:center;
}}
</style></head>
<body>
<div class="canvas">
  <div class="aura" style="width:680px;height:680px;top:-120px;right:-180px;background:radial-gradient(circle,{'#0D5231,#0A4E66' if dark else '#B9F3CE,#C5EEFA'},transparent 72%);opacity:{'0.55' if dark else '0.8'};"></div>
  <div class="aura" style="width:620px;height:620px;bottom:80px;left:-200px;background:radial-gradient(circle,{'#0A4E66' if dark else '#C5EEFA'},transparent 72%);opacity:{'0.45' if dark else '0.72'};"></div>

  <!-- Header Block (inside safe zone) -->
  <div style="width:100%;position:relative;z-index:5;display:flex;flex-direction:column;gap:20px;text-align:center;align-items:center;">
    <div style="display:flex;align-items:center;gap:14px;">
      <span class="chip" style="background:{tag_bg};color:{tag_fg};font-size:18px;padding:10px 20px;">{slide_num} · {tag}</span>
    </div>
    <h1 class="font-display" style="font-size:64px;font-weight:800;line-height:1.06;max-width:900px;">{headline_html}</h1>
    <p style="font-size:24px;line-height:1.48;color:{muted};max-width:840px;font-weight:500;">{sub}</p>
  </div>

  <!-- Center Stage: Realistic Phone Mockup + Mascot Vegi -->
  <div style="position:relative;z-index:5;display:flex;align-items:flex-end;justify-content:center;width:100%;margin:16px 0;">
    <div class="phone-frame" style="width:490px;">
      <div class="phone-screen" style="width:462px;height:960px;background:{'#0B1410' if dark else '#F4FAF5'};">
        <div class="phone-statusbar" style="background:{'#0B1410' if dark else '#F4FAF5'};color:{'#E6F4EA' if dark else '#0F291A'};">
          <span>09:41</span>
          <div class="phone-notch"></div>
          <span class="font-mono" style="font-size:12px;">5G · 98%</span>
        </div>
        <div style="flex:1;overflow:hidden;">
          <img src="{screenshot}" style="width:100%;height:100%;object-fit:cover;object-position:top;" />
        </div>
      </div>
    </div>

    <img src="{mascot}" style="position:absolute;right:12px;bottom:-16px;width:285px;height:285px;object-fit:contain;filter:drop-shadow(0 24px 32px rgba(7,24,15,0.34));" />
  </div>

  <!-- Bottom Feature Pills (above IG/TikTok caption safe zone) -->
  <div style="position:relative;z-index:5;width:100%;display:flex;flex-direction:column;align-items:center;gap:18px;">
    <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;">
      {"".join(f'<span class="font-mono" style="padding:11px 18px;border-radius:14px;background:{card_bg};border:1.5px solid {card_bd};font-size:17px;font-weight:600;color:{fg};">{p}</span>' for p in footer_pills)}
    </div>
    <div style="font-size:18px;font-weight:700;color:{accent_c};letter-spacing:0.01em;">
      VegiWash · WashOps IoT  |  github.com/KingVolveyRAY/VegiWash
    </div>
  </div>
</div>
</body></html>"""


async def render_html_to_png(browser, html: str, width: int, height: int, out_path: Path):
    page = await browser.new_page(viewport={"width": width, "height": height, "device_scale_factor": 1})
    await page.set_content(html, wait_until="networkidle")
    await page.evaluate("() => document.fonts.ready")
    await page.wait_for_timeout(250)
    await page.screenshot(path=str(out_path), type="png")
    await page.close()
    kb = out_path.stat().st_size / 1024
    print(f"  Saved {out_path.relative_to(ROOT)} ({width}x{height}, {kb:.0f} KB)")


async def main():
    mascots = {
        "greet": b64_png(MASCOT_DIR / "vegi-01-greet.png"),
        "monitor": b64_png(MASCOT_DIR / "vegi-02-monitor.png"),
        "harvest": b64_png(MASCOT_DIR / "vegi-03-harvest.png"),
    }

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=find_chrome(), headless=True)
        try:
            shots = await capture_live_app_shots(browser)

            print("\n=== Rendering 4 Landscape Showcases (1920x1080) ===")
            landscapes = [
                (
                    "01-VegiWash-Overview-Light-Landscape.png",
                    landscape_html(
                        dark=False,
                        tag="Material You Expressive · Light Mode",
                        headline="Kendali Cuci Sayur Berbasis IoT.",
                        accent="IoT.",
                        sub="Antarmuka hidup dengan GSAP WordReveal, Lenis smooth scroll, Motion spring cards, dan simulasi pipeline interaktif.",
                        badges=["Next.js 15", "Neon Postgres", "GSAP + Lenis", "Vercel Ready"],
                        screenshot=shots["desk_home_light"],
                        url_label="vegiwash.vercel.app",
                        mascot=mascots["greet"],
                    ),
                ),
                (
                    "02-VegiWash-DarkMode-MaterialYou-Landscape.png",
                    landscape_html(
                        dark=True,
                        tag="Tema Adaptif · Dark Mode Botani",
                        headline="Nyaman Dipantau Siang dan Malam.",
                        accent="Malam.",
                        sub="Palet hijau botani gelap berkontras tinggi WCAG AA dengan navbar adaptif yang menyusut otomatis saat digulir.",
                        badges=["Dark + Light Toggle", "WCAG AA", "Phosphor Icons", "Responsive"],
                        screenshot=shots["desk_home_dark"],
                        url_label="vegiwash.vercel.app",
                        mascot=mascots["monitor"],
                    ),
                ),
                (
                    "03-VegiWash-Live-Dashboard-Console-Landscape.png",
                    landscape_html(
                        dark=False,
                        tag="Live Console · Neon PostgreSQL",
                        headline="Telemetri pH & Turbidity Real-Time.",
                        accent="Real-Time.",
                        sub="Kontrol motor DC, nozzle air, servo pendorong, konveyor UV-C, blower pengering, serta proteksi Auto-Stop turbidity.",
                        badges=["4-Stage Pipeline", "Auto-Stop > 50 NTU", "Live SVG Gauges", "Gemini Vision"],
                        screenshot=shots["desk_dash_light"],
                        url_label="vegiwash.vercel.app/dashboard",
                        mascot=mascots["monitor"],
                    ),
                ),
                (
                    "04-VegiWash-ESP32-Firmware-Landscape.png",
                    landscape_html(
                        dark=False,
                        tag="Hardware Ready · ESP32 + LCD 20x4",
                        headline="Siap Flash ke ESP32 dalam Menit.",
                        accent="ESP32",
                        sub="Salin kode firmware lengkap, skrip LCD I2C 20x4, simulator Python, dan token JWT langsung dari halaman hardware.",
                        badges=["esp32_firmware.ino", "lcd_display.ino", "JWT Bearer Auth", "REST API"],
                        screenshot=shots["desk_arduino"],
                        url_label="vegiwash.vercel.app/arduino",
                        mascot=mascots["harvest"],
                    ),
                ),
            ]
            for fname, html in landscapes:
                await render_html_to_png(browser, html, 1920, 1080, OUT_LAND / fname)

            print("\n=== Rendering 4 Portrait Showcases (1080x1920 · IG & TikTok) ===")
            portraits = [
                (
                    "01-VegiWash-Intro-Portrait-IG-TikTok.png",
                    portrait_html(
                        dark=False,
                        slide_num="01",
                        tag="Material You IoT",
                        headline="Kenalan sama VegiWash!",
                        accent="VegiWash!",
                        sub="Web kontrol pencucian sayuran berbasis Next.js, Neon Postgres, dan ESP32.",
                        screenshot=shots["mob_home_light"],
                        mascot=mascots["greet"],
                        footer_pills=["Next.js 15", "Material You", "GSAP + Lenis"],
                    ),
                ),
                (
                    "02-VegiWash-Live-Console-Portrait-IG-TikTok.png",
                    portrait_html(
                        dark=True,
                        slide_num="02",
                        tag="Mode Gelap · Live Sensor",
                        headline="Pantau pH & Air Keruh dari HP.",
                        accent="HP.",
                        sub="Gauge pH, turbidity NTU, dan tombol Auto-Stop langsung aktif di layar ponsel.",
                        screenshot=shots["mob_dash_dark"],
                        mascot=mascots["monitor"],
                        footer_pills=["pH Sensor", "Auto-Stop NTU", "Dark Mode"],
                    ),
                ),
                (
                    "03-VegiWash-Riwayat-QC-Portrait-IG-TikTok.png",
                    portrait_html(
                        dark=False,
                        slide_num="03",
                        tag="Quality Control · Neon DB",
                        headline="Riwayat Sesi & Laporan CSV.",
                        accent="CSV.",
                        sub="Semua hasil cuci, rata-rata pH, dan skor kebersihan otomatis terekam rapi.",
                        screenshot=shots["mob_history_light"],
                        mascot=mascots["harvest"],
                        footer_pills=["Neon Postgres", "Grafik 200 Data", "Ekspor CSV"],
                    ),
                ),
                (
                    "04-VegiWash-ESP32-Hardware-Portrait-IG-TikTok.png",
                    portrait_html(
                        dark=True,
                        slide_num="04",
                        tag="Hardware IoT · Siap Pakai",
                        headline="Firmware ESP32 & LCD 20x4.",
                        accent="ESP32",
                        sub="Tinggal salin kode firmware, pasang token JWT, dan sambungkan ke mesin fisik.",
                        screenshot=shots["mob_arduino_dark"],
                        mascot=mascots["monitor"],
                        footer_pills=["ESP32 + CAM", "LCD I2C 20x4", "Vercel Ready"],
                    ),
                ),
            ]
            for fname, html in portraits:
                await render_html_to_png(browser, html, 1080, 1920, OUT_PORT / fname)

            print(f"\nQA_TEMP_EMAIL={shots['_qa_email']}")
        finally:
            await browser.close()

    print("ALL 8 SHOWCASE IMAGES (4 LANDSCAPE + 4 PORTRAIT) GENERATED!")


if __name__ == "__main__":
    asyncio.run(main())
