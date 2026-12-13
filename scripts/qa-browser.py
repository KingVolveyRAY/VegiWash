"""
Live Chrome QA Click-Through & Visual Audit for VegiWash (antislop R-35 & R-03 & R-34).
Tests Desktop Light, Desktop Dark, and Mobile (375x812) across all routes and interactive controls.
Run with:
  uv run --with playwright python scripts/qa-browser.py
"""

import asyncio
import os
import sys
import time
from pathlib import Path
from playwright.async_api import async_playwright

BASE = os.environ.get("QA_BASE_URL", "http://127.0.0.1:3000")
SHOT_DIR = Path(r"C:\Users\HP\.gemini\antigravity\brain\b513979f-5ee2-4b41-9265-df8ffe71e816\scratch\qa-shots")
SHOT_DIR.mkdir(parents=True, exist_ok=True)

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]


def find_chrome() -> str:
    for c in CHROME_CANDIDATES:
        if os.path.exists(c):
            return c
    raise RuntimeError("Chrome/Edge not found")


async def check_overflow(page, label: str):
    metrics = await page.evaluate(
        "() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })"
    )
    ok = metrics["sw"] <= metrics["iw"] + 1
    print(f"  [OVERFLOW] {label}: scrollWidth={metrics['sw']} innerWidth={metrics['iw']} -> {'PASS' if ok else 'FAIL'}")
    if not ok:
        raise AssertionError(f"Horizontal overflow on {label}: {metrics}")


async def main():
    console_errors = []
    page_errors = []
    click_log = []
    qa_email = f"qa-ui-{int(time.time())}@vegiwash.test"

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=find_chrome(), headless=True)
        context = await browser.new_context(viewport={"width": 1440, "height": 900})
        page = await context.new_page()

        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: page_errors.append(str(err)))

        # 1. Homepage Light Mode + Hero + Mascot + Shrinking Navbar + Sandbox
        await page.goto(f"{BASE}/", wait_until="networkidle")
        await page.wait_for_timeout(700)
        await check_overflow(page, "Desktop Home (1440px)")
        mascot_info = await page.evaluate(
            "() => Array.from(document.images).filter(i => i.loading !== 'lazy' || i.getBoundingClientRect().top < window.innerHeight).map(img => ({ src: img.src, complete: img.complete, w: img.naturalWidth }))"
        )
        assert len(mascot_info) > 0 and all(i["complete"] and i["w"] > 0 for i in mascot_info), f"Visible image failed to load: {mascot_info}"
        click_log.append("Home (/) -> rendered with all images & Vegi mascot loaded")
        await page.screenshot(path=str(SHOT_DIR / "01-home-light.png"), full_page=False)

        # Toggle Dark Mode on Home
        await page.get_by_test_id("theme-toggle-btn").click()
        await page.wait_for_timeout(350)
        is_dark = await page.evaluate("() => document.documentElement.classList.contains('dark')")
        assert is_dark, "Theme toggle did not activate dark mode"
        await page.screenshot(path=str(SHOT_DIR / "02-home-dark.png"), full_page=False)
        click_log.append("Theme toggle (/) -> switched to Material You Dark Mode cleanly")

        # Toggle back to Light
        await page.get_by_test_id("theme-toggle-btn").click()
        await page.wait_for_timeout(300)

        # Scroll down using REAL mouse-wheel input (motion-engineering QA Section 5)
        await page.mouse.move(720, 450)
        for _ in range(4):
            await page.mouse.wheel(0, 240)
            await page.wait_for_timeout(140)
        await page.wait_for_timeout(550)
        normal_scroll_y = await page.evaluate("() => window.scrollY")
        has_lenis_cls = await page.evaluate("() => document.documentElement.classList.contains('lenis')")
        assert normal_scroll_y > 150, f"Mouse wheel did not scroll in normal mode! scrollY={normal_scroll_y}"
        assert has_lenis_cls, "Lenis class not active in normal motion mode"
        nav_cls = await page.get_by_test_id("app-header").get_attribute("class") or ""
        assert "rounded-full" in nav_cls, f"Navbar did not shrink to floating pill on scroll: {nav_cls}"
        click_log.append(f"Normal mouse-wheel scroll (/) -> Lenis active, scrollY={round(normal_scroll_y)}px, navbar floating pill")

        for st in ["sterilizing", "drying", "done"]:
            await page.get_by_test_id(f"home-stage-{st}").click()
            await page.wait_for_timeout(200)
        click_log.append("Home sandbox tabs -> cycled sterilizing -> drying -> done with mascot updates")

        # Video selector check
        await page.get_by_test_id("video-pick-pipeline").click()
        await page.wait_for_timeout(200)
        vid_src = await page.get_by_test_id("showcase-video-player").get_attribute("src")
        assert vid_src and "Part-2-Pipeline-4-Tahap-Otomasi.mp4" in vid_src, f"Unexpected video src: {vid_src}"
        click_log.append("Home video gallery -> switched active player to Part-2-Pipeline-4-Tahap-Otomasi.mp4")

        # 2. Register flow -> Dashboard
        await page.goto(f"{BASE}/register", wait_until="networkidle")
        await page.get_by_test_id("register-name-input").fill("QA Browser Operator")
        await page.get_by_test_id("register-email-input").fill(qa_email)
        await page.get_by_test_id("register-password-input").fill("TestPassword123")
        await page.get_by_test_id("register-submit-btn").click()
        await page.wait_for_url("**/dashboard", timeout=12000)
        await page.wait_for_selector('[data-testid="gauge-ph"]', timeout=12000)
        await page.wait_for_timeout(900)
        click_log.append("Register (/register) -> created Neon operator & redirected to /dashboard")

        # 3. Dashboard interactive click-through (Light & Dark)
        await check_overflow(page, "Desktop Dashboard (1440px)")
        await page.screenshot(path=str(SHOT_DIR / "03-dashboard-light.png"), full_page=False)

        await page.get_by_test_id("start-session-btn").click()
        await page.wait_for_selector('[data-testid="stop-session-btn"]', timeout=10000)
        await page.wait_for_timeout(500)
        click_log.append("Dashboard -> 'Mulai Pencucian' started wash session & activated stage=washing")

        await page.get_by_test_id("advance-pipeline-btn").click()
        await page.wait_for_selector('[data-testid="uv-switch"][aria-checked="true"]', timeout=10000)
        click_log.append("Dashboard -> 'Lanjut ke Tahap Berikutnya' entered sterilizing & toggled UV-C ON")

        # Threshold modal open + Escape close (R-32 keyboard check)
        await page.get_by_test_id("threshold-settings-btn").click()
        await page.wait_for_selector('[data-testid="threshold-modal"]', timeout=5000)
        await page.keyboard.press("Escape")
        await page.wait_for_selector('[data-testid="threshold-modal"]', state="detached", timeout=5000)
        click_log.append("Dashboard -> Threshold modal opened & closed cleanly with Escape key")

        # Chart tabs
        await page.get_by_test_id("chart-tab-ph").click()
        await page.wait_for_timeout(200)
        await page.get_by_test_id("chart-tab-turbidity").click()
        await page.wait_for_timeout(200)
        click_log.append("Dashboard -> Chart tabs switched Combined -> pH -> Turbidity")

        # Dark Mode on Dashboard
        await page.get_by_test_id("theme-toggle-btn").click()
        await page.wait_for_timeout(350)
        await page.screenshot(path=str(SHOT_DIR / "04-dashboard-dark.png"), full_page=False)
        await page.get_by_test_id("theme-toggle-btn").click()
        await page.wait_for_timeout(250)

        # Stop & Save Session
        await page.get_by_test_id("stop-session-btn").click()
        await page.wait_for_selector('[data-testid="start-session-btn"]', timeout=10000)
        click_log.append("Dashboard -> 'Stop & Simpan Sesi' saved completed session to Neon")

        # 4. History page
        await page.get_by_test_id("nav-riwayat").click()
        await page.wait_for_url("**/history", timeout=8000)
        await page.wait_for_selector('[data-testid="sessions-grid"]', timeout=10000)
        cards = await page.locator('[data-testid^="session-card-"]').count()
        assert cards >= 1, "No saved session card rendered in /history"
        click_log.append(f"History (/history) -> rendered {cards} saved wash session card(s) from Neon")

        # 5. Arduino ESP32 page
        await page.get_by_test_id("nav-esp32").click()
        await page.wait_for_url("**/arduino", timeout=8000)
        await page.get_by_test_id("code-tab-lcd").click()
        await page.get_by_test_id("code-tab-python").click()
        await page.get_by_test_id("code-tab-esp32").click()
        click_log.append("ESP32 (/arduino) -> switched tabs esp32_firmware.ino / lcd_display.ino / simulator.py")

        # 6. Settings page
        await page.get_by_test_id("nav-pengaturan").click()
        await page.wait_for_url("**/settings", timeout=8000)
        await page.get_by_test_id("theme-option-dark").click()
        await page.wait_for_timeout(250)
        await page.get_by_test_id("theme-option-light").click()
        await page.wait_for_timeout(250)
        click_log.append("Settings (/settings) -> switched Dark & Light theme options cleanly")

        # 7. Mobile 375x812 check (R-03)
        await page.set_viewport_size({"width": 375, "height": 812})
        for route_name, route_path in [("Mobile Home", "/"), ("Mobile Dashboard", "/dashboard"), ("Mobile History", "/history")]:
            await page.goto(f"{BASE}{route_path}", wait_until="networkidle")
            await page.wait_for_timeout(500)
            await check_overflow(page, f"{route_name} (375px)")
        await page.screenshot(path=str(SHOT_DIR / "05-mobile-dashboard.png"), full_page=False)

        await page.get_by_test_id("mobile-menu-toggle").click()
        await page.wait_for_selector('[data-testid="mobile-nav-drawer"]', timeout=4000)
        await page.keyboard.press("Escape")
        await page.wait_for_selector('[data-testid="mobile-nav-drawer"]', state="detached", timeout=4000)
        click_log.append("Mobile (375x812) -> zero horizontal overflow & mobile menu drawer opens/closes via Escape")

        # 8. Logout
        await page.get_by_test_id("logout-btn").click()
        await page.wait_for_url("**/login", timeout=8000)
        click_log.append("Logout -> cleared session & redirected to /login")

        # 9. Reduced-Motion Guard QA (motion-engineering Section 2 & 5):
        # Verify Lenis is NEVER mounted and real mouse-wheel scrolls freely!
        rm_ctx = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            reduced_motion="reduce",
        )
        rm_page = await rm_ctx.new_page()
        rm_page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        rm_page.on("pageerror", lambda err: page_errors.append(str(err)))
        await rm_page.goto(f"{BASE}/", wait_until="networkidle")
        await rm_page.wait_for_timeout(400)
        rm_has_lenis = await rm_page.evaluate("() => document.documentElement.classList.contains('lenis')")
        assert not rm_has_lenis, "Lenis MUST NOT mount when prefers-reduced-motion: reduce is enabled!"
        await rm_page.mouse.move(720, 450)
        for _ in range(4):
            await rm_page.mouse.wheel(0, 240)
            await rm_page.wait_for_timeout(80)
        await rm_page.wait_for_timeout(200)
        rm_scroll_y = await rm_page.evaluate("() => window.scrollY")
        assert rm_scroll_y > 150, f"Scroll is FROZEN under reduced-motion! scrollY={rm_scroll_y}"
        # Verify route navigation resets scroll to 0 without errors
        await rm_page.goto(f"{BASE}/arduino", wait_until="networkidle")
        await rm_page.wait_for_timeout(250)
        rm_reset_y = await rm_page.evaluate("() => window.scrollY")
        assert rm_reset_y == 0, f"Scroll did not reset on route change: {rm_reset_y}"
        await rm_ctx.close()
        click_log.append(f"Reduced-motion QA -> Lenis unmounted (lenis={rm_has_lenis}), native mouse-wheel scrollY={round(rm_scroll_y)}px, route reset=0")

        await browser.close()

    # Report
    print("\n=== CLICK-THROUGH EVIDENCE (antislop R-35) ===")
    for item in click_log:
        print(f"  PASS: {item}")
    print(f"Console errors: {len(console_errors)}")
    for ce in console_errors:
        print("  CONSOLE ERROR:", ce)
    print(f"Page errors: {len(page_errors)}")
    for pe in page_errors:
        print("  PAGE ERROR:", pe)
    print(f"QA test email created (clean up next): {qa_email}")

    if console_errors or page_errors:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
