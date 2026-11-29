"""Real headless Chromium browser end-to-end tests using Playwright.

Starts a local static HTTP server serving web/dist/ and tests:
- Homepage search, autocomplete, model normalization, and typo tolerance
- Equipment model page, fit-trap alert, OEM vs 3rd-party filtering, incompatible warnings
- Side-by-side comparison page
- Replacement product page & compatible model table
- CA/US region switcher persistence
- Mobile responsiveness (390x844 viewport with zero horizontal overflow)
- Technical SEO tags (title, description, canonical, single h1, JSON-LD, sitemap.xml, robots.txt)
- Broken-link / error reporting UI
"""

from __future__ import annotations

import functools
import http.server
import socketserver
import threading
import urllib.request
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
DIST_DIR = ROOT_DIR / "web" / "dist"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:  # noqa: A002
        return


@pytest.fixture(scope="module")
def static_server_url() -> str:
    assert DIST_DIR.exists(), "Run `npm run build` inside web/ before running browser E2E tests."
    handler = functools.partial(QuietHandler, directory=str(DIST_DIR))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{port}"
    httpd.shutdown()
    httpd.server_close()


def test_seo_sitemap_and_robots(static_server_url: str) -> None:
    sitemap = urllib.request.urlopen(f"{static_server_url}/sitemap.xml").read().decode("utf-8")
    assert "<urlset" in sitemap
    assert "/models/winix-5500-2/" in sitemap
    assert "/parts/honeywell-hrf-r1/" in sitemap
    assert "/compare/honeywell-hpa300/" in sitemap
    assert "/guides/blueair-blue-pure-generation-trap/" in sitemap

    robots = urllib.request.urlopen(f"{static_server_url}/robots.txt").read().decode("utf-8")
    assert "Allow: /" in robots
    assert "Disallow: /admin/" in robots


def test_user_journeys_and_mobile_responsiveness(static_server_url: str) -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1280, "height": 900})
        page = context.new_page()

        # 1. Homepage load & SEO metadata
        page.goto(f"{static_server_url}/", wait_until="networkidle")
        assert "FitLedger" in page.title()
        assert page.locator("h1").count() == 1
        assert page.locator('link[rel="canonical"]').count() == 1
        assert page.locator('meta[name="description"]').get_attribute("content")
        assert page.locator('script[type="application/ld+json"]').count() >= 1

        # 2. Typo-tolerant & normalized search autocomplete
        search_input = page.locator("#model-search-input")
        # Test hyphen-free lookup: "hpa 300" -> Honeywell HPA300
        search_input.fill("hpa 300")
        results = page.locator("#model-search-input-results")
        results.wait_for(state="visible")
        assert "Honeywell HPA300" in results.inner_text()

        # Test Costco Canada SKU alias lookup: "1051641" -> Winix C535
        search_input.fill("1051641")
        assert "Winix C535" in results.inner_text()

        # Test typo tolerance: "leviot cor 300" -> Levoit Core 300
        search_input.fill("leviot cor 300")
        assert "Levoit Core 300" in results.inner_text()

        # Navigate directly to Winix 5500-2 via search autocomplete
        search_input.fill("winx 5500-2")
        assert "Winix 5500-2" in results.inner_text()
        results.locator('a[href="/models/winix-5500-2/"]').first.click()
        page.wait_for_url("**/models/winix-5500-2/")

        # 3. Verify Equipment Model Page content, fit-trap alert, incompatible warning & SEO
        assert page.locator("h1").count() == 1
        assert "Winix 5500-2" in page.locator("h1").inner_text()
        assert page.locator("#fit-trap-alert").is_visible()
        assert "116130" in page.content()
        assert "Verified Incompatible Filters" in page.content()

        # 4. Region toggle CA -> US persists across navigation
        page.locator("#region-btn-us").click()
        assert page.locator("body").get_attribute("data-region") == "US"

        # 5. Test Honeywell HPA300 model page -> filter pills -> comparison page -> part page
        page.goto(f"{static_server_url}/models/honeywell-hpa300/", wait_until="networkidle")
        assert page.locator("body").get_attribute("data-region") == "US"
        assert "Honeywell HPA300" in page.locator("h1").inner_text()

        # Filter pills: Third-Party Only
        page.locator('[data-part-filter="third-party"]').click()
        visible_third_party = page.locator('#compatible-parts-list .part-card[data-oem="third-party"]').count()
        assert visible_third_party >= 1

        # Follow comparison page link
        page.locator("#compare-options-btn").click()
        page.wait_for_url("**/compare/honeywell-hpa300/")
        assert page.locator("#comparison-table tbody tr").count() >= 2

        # Follow replacement product link
        page.locator('a[href="/parts/honeywell-hrf-r1/"]').first.click()
        page.wait_for_url("**/parts/honeywell-hrf-r1/")
        assert "HRF-R1" in page.locator("h1").inner_text()
        assert page.locator('script[type="application/ld+json"]').count() >= 2

        # Test issue report form submission UI
        page.locator("#report-details").fill("SYNTHETIC_TEST_FIXTURE verifying error report form behavior")
        page.locator("#report-submit-btn").click()
        assert page.locator("#report-feedback").inner_text().strip() != ""

        # Verify trust, legal, and guide pages render cleanly
        for path in [
            "/categories/air-purifier-filters/",
            "/brands/winix/",
            "/guides/",
            "/guides/blueair-blue-pure-generation-trap/",
            "/affiliate-disclosure/",
            "/privacy/",
            "/about/",
            "/contact/",
        ]:
            resp = page.goto(f"{static_server_url}{path}", wait_until="networkidle")
            assert resp is not None and resp.status == 200, f"Unexpected status on {path}"
            assert page.locator("h1").count() == 1, f"Expected single h1 on {path}"

        # 6. Mobile responsiveness check (390x844 iPhone viewport — no horizontal overflow)
        mobile_page = browser.new_page(viewport={"width": 390, "height": 844})
        for path in ["/", "/models/winix-5500-2/", "/compare/honeywell-hpa300/", "/parts/honeywell-hrf-r1/"]:
            mobile_page.goto(f"{static_server_url}{path}", wait_until="networkidle")
            overflow = mobile_page.evaluate(
                "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
            )
            assert overflow <= 2, f"Horizontal overflow detected on mobile for {path}: {overflow}px"

        browser.close()


def test_admin_dashboard_browser_auth_and_kpis(monkeypatch: pytest.MonkeyPatch) -> None:
    """Launch the FastAPI admin server on a random localhost port and verify auth & rendering in Chromium."""
    import os
    import socket
    import subprocess
    import sys
    import time

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]

    env = os.environ.copy()
    env["PYTHONPATH"] = str(ROOT_DIR)
    env["ADMIN_USERNAME"] = "founder-e2e"
    env["ADMIN_PASSWORD"] = "Strong-E2E-Pass-987654!"
    env["MONETIZATION_ACTIVE"] = "false"

    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "admin.app:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
            "--log-level",
            "warning",
        ],
        cwd=str(ROOT_DIR),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    base_url = f"http://127.0.0.1:{port}"
    try:
        # Wait for health endpoint
        ready = False
        for _ in range(40):
            try:
                with urllib.request.urlopen(f"{base_url}/health", timeout=1) as resp:
                    if resp.status == 200:
                        ready = True
                        break
            except Exception:
                time.sleep(0.15)
        assert ready, "Admin uvicorn server failed to start in time"

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)

            # Unauthenticated request must return 401
            unauth_ctx = browser.new_context()
            unauth_page = unauth_ctx.new_page()
            unauth_resp = unauth_page.goto(f"{base_url}/admin", wait_until="domcontentloaded")
            assert unauth_resp is not None and unauth_resp.status == 401
            unauth_ctx.close()

            # Authenticated founder session renders KPI dashboard
            auth_ctx = browser.new_context(
                http_credentials={
                    "username": "founder-e2e",
                    "password": "Strong-E2E-Pass-987654!",
                },
                viewport={"width": 1280, "height": 900},
            )
            auth_page = auth_ctx.new_page()
            auth_resp = auth_page.goto(f"{base_url}/admin", wait_until="networkidle")
            assert auth_resp is not None and auth_resp.status == 200
            body_text = auth_page.locator("body").inner_text()
            assert "FitLedger" in body_text
            assert "Monetization: INACTIVE" in body_text
            assert "180" in body_text or "Equipment Models" in body_text
            auth_ctx.close()
            browser.close()
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()

