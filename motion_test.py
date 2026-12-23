import os
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

CAPTURE_WIDTHS = [1440, 390, 800]


def main():
    Path("screens").mkdir(exist_ok=True)
    server = subprocess.Popen(
        ["node", "server.js"],
        env={**os.environ, "RR_TEST": "1", "PORT": "0"},
        stdout=subprocess.PIPE,
        text=True,
    )
    base_url = server.stdout.readline().split()[-1]

    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                channel="chrome", args=["--no-proxy-server"]
            )
            page = browser.new_page()
            page.route(
                "https://tile.openstreetmap.org/**", lambda route: route.abort()
            )
            page.add_init_script("localStorage.setItem('rr-motion','pause')")
            page.emulate_media(reduced_motion="no-preference")

            page.goto(base_url)
            video = page.locator("video")
            page.wait_for_timeout(1450)

            metrics = video.evaluate(
                "v => [v.videoWidth, v.videoHeight, v.currentTime, v.duration, v.muted, v.loop]"
            )
            print(metrics)
            assert video.evaluate(
                "v => v.videoWidth === 1920 && v.currentTime > 0 && v.muted && v.loop"
            )

            # Loop
            video.evaluate("v => v.currentTime = 9.7")
            page.wait_for_timeout(950)
            assert video.evaluate("v => v.currentTime < 3 && !v.paused")
            assert video.evaluate("v => v.autoplay && !v.controls")
            assert not page.locator(".ride button").count()

            for width in CAPTURE_WIDTHS:
                page.set_viewport_size({"width": width, "height": 940})
                page.locator(".hero").screenshot(path=f"screens/video{width}.png")

            page.reload()
            page.wait_for_timeout(950)
            assert video.evaluate("v => !v.paused")

            # Reduced motion
            page.emulate_media(reduced_motion="reduce")
            video.wait_for(state="detached", timeout=3000)
            page.emulate_media(reduced_motion="no-preference")
            video.wait_for()

            # Fallback
            page.route("**/recovery.mp4", lambda route: route.abort())
            page.reload()
            page.wait_for_timeout(900)
            assert not video.count()

            print(
                "Autoplay, loop, no controls, reload, reduced motion and poster checks passed"
            )
            browser.close()
    finally:
        server.terminate()


if __name__ == "__main__":
    main()
