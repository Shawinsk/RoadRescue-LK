import os
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

VIEWPORT_WIDTHS = [320, 360, 390, 768, 1024, 1440]
BOOKING_STEPS = ["Contacted", "Confirmed", "Dispatched", "Completed"]


def main():
    Path("screens").mkdir(exist_ok=True)
    server = subprocess.Popen(
        ["node", "server.js"],
        env={**os.environ, "RR_TEST": "1", "PORT": "0"},
        stdout=subprocess.PIPE,
        text=True,
    )
    base_url = server.stdout.readline().split()[-1]
    admin_password = server.stdout.readline().split()[-1]

    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                channel="chrome", args=["--no-proxy-server"]
            )
            page = browser.new_page(viewport={"width": 1440, "height": 1050})
            page.route(
                "https://tile.openstreetmap.org/**", lambda route: route.abort()
            )
            page.set_default_timeout(10000)
            page.route("https://www.google.com/maps**", lambda route: route.abort())

            page_errors = []
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            def click_text(label):
                page.get_by_text(label, exact=True).first.click()

            def fill_field(name, value):
                page.locator(f"[name={name}]").fill(value)

            def wait_for_text(label):
                page.get_by_text(label, exact=True).first.wait_for()

            def capture(name):
                if os.getenv("RR_SKIP_EXPORT"):
                    return
                page.wait_for_timeout(900)
                page.screenshot(path=f"screens/{name}.png")
                if name != "dispatch":
                    Path("figma").mkdir(exist_ok=True)
                    svg_markup = page.evaluate(
                        Path("export-layout.js").read_text(encoding="utf8")
                    )
                    Path("figma", f"{name}.svg").write_text(
                        svg_markup, encoding="utf8"
                    )

            # Customer
            page.goto(base_url)
            wait_for_text("Summit Auto Care")
            capture("customer")

            for width in VIEWPORT_WIDTHS:
                page.set_viewport_size({"width": width, "height": 900})
                assert page.evaluate("document.body.scrollWidth") == width, width

            page.set_viewport_size({"width": 390, "height": 900})
            capture("mobile")
            click_text("Map")
            page.locator(".map").wait_for()
            click_text("List")

            # Location picker
            page.context.grant_permissions(["geolocation"], origin=base_url)
            page.context.set_geolocation({"latitude": 7.2906, "longitude": 80.6337})
            page.get_by_text("Use my location").click()
            wait_for_text("Lake City Auto")
            click_text("Set manually")
            click_text("Kurunegala")
            wait_for_text("Summit Auto Care")

            # Booking
            click_text("Battery")
            click_text("Book online →")
            fill_field("name", "Test Driver")
            fill_field("phone", "0710000000")
            click_text("Book service")
            wait_for_text("RR-00001")
            tracking_url = page.url

            page.reload()
            wait_for_text("Request received")
            click_text("Track booking")
            fill_field("code", "RR-00001")
            fill_field("phone", "0710000000")
            click_text("Find booking")
            wait_for_text("Request received")

            # Signup
            page.locator("footer").get_by_text("Join as provider", exact=True).click()
            fill_field("name", "Demo Tyres")
            fill_field("phone", "0710000000")
            fill_field("lat", "7.485")
            fill_field("lng", "80.36")
            click_text("Preview pin")
            assert "7.485,80.36" in page.locator("iframe").get_attribute("src")
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            certificate = b"%PDF-1.4" + b"0" * 15000
            page.locator("[name=certificate]").set_input_files(
                {"name": "test.pdf", "mimeType": "application/pdf", "buffer": certificate}
            )
            fill_field("city", "Kurunegala")
            fill_field("contactName", "Demo")
            page.locator("[name=services]").first.check()
            click_text("Submit application")
            wait_for_text("Application received")

            # Admin
            page.goto(f"{base_url}/admin")
            fill_field("password", admin_password)
            click_text("Sign in")
            wait_for_text("Pending approvals")
            page.set_viewport_size({"width": 1440, "height": 960})
            page.mouse.move(900, 10)
            capture("admin")

            click_text("Pending approvals")
            click_text("Review")
            with page.expect_download() as br:
                click_text("Download BR certificate")
            assert br.value.path().read_bytes() == certificate
            page.check("[name=callsEnabled]")
            page.select_option("[name=verification]", label="Approved")
            fill_field("proof", "Call: checked")
            page.check("[name=active]")
            click_text("Save provider")
            wait_for_text("No records match this view.")

            page.goto(base_url)
            click_text("Demo Tyres")
            page.locator('a[href="tel:0710000000"]').first.wait_for()
            page.locator('a[href="https://wa.me/94710000000"]').first.wait_for()

            # Dispatch
            page.goto(f"{base_url}/admin/bookings")
            for step in BOOKING_STEPS:
                click_text("Manage")
                if step == "Confirmed":
                    fill_field("price", "2500")
                    capture("dispatch")
                click_text(f"Mark {step}")
                page.locator(f"td .{step}").wait_for()

                if step == "Confirmed":
                    click_text("Commissions")
                    page.locator("td .Due").wait_for()
                    assert not page.get_by_text("Settle", exact=True).count()
                    page.goto(f"{base_url}/admin/bookings")

            # Commissions
            click_text("Commissions")
            click_text("Settle")
            fill_field("reference", "DEMO-01")
            click_text("Save")
            wait_for_text("DEMO-01")

            click_text("Reports")
            with page.expect_download() as download_info:
                click_text("Export CSV")
            csv_text = download_info.value.path().read_text(encoding="utf-8-sig")
            assert '"2500.00","250.00"' in csv_text

            # Settings & rating
            click_text("Settings")
            fill_field("rate", "12")
            with page.expect_response(f"{base_url}/rate") as saved_response:
                click_text("Save")
            assert saved_response.value.ok
            page.reload()
            page.locator("[name=rate]").wait_for()
            assert page.locator("[name=rate]").input_value() == "12"

            click_text("Audit logs")
            wait_for_text("Collected")
            click_text("Sign out")
            wait_for_text("Sign in")

            page.goto(tracking_url)
            click_text("Submit rating")
            wait_for_text("Thanks for your 5/5 rating.")

            assert not page_errors, page_errors
            print("Browser flow passed")
            browser.close()
    finally:
        server.terminate()


if __name__ == "__main__":
    main()
