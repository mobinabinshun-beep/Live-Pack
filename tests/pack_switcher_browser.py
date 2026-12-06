from __future__ import annotations

import hashlib
import json
import shutil
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]


def git_blob_sha(data: bytes) -> str:
    return hashlib.sha1(b"blob " + str(len(data)).encode("ascii") + bytes([0]) + data).hexdigest()


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, _format, *_args):
        pass


def main() -> None:
    emergency = ROOT / "emergency"
    if emergency.exists():
        raise RuntimeError("Refusing to overwrite an existing emergency fixture directory.")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base_url = f"http://127.0.0.1:{server.server_address[1]}/"
    emergency_url = base_url + "emergency/"

    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            page = browser.new_page()
            page.goto(base_url, wait_until="domcontentloaded")
            page.wait_for_function("document.documentElement.dataset.packSwitcherChecked === 'true'")
            switcher = page.locator("#nu-pack-switcher")
            assert switcher.get_attribute("hidden") is not None, "Switcher must stay hidden without a candidate."

            emergency.mkdir()
            runtime = emergency / "runtime"
            runtime.mkdir()
            wrapper = b"<!doctype html><title>Emergency browser fixture</title>"
            (emergency / "index.html").write_bytes(wrapper)
            manifest = {
                "schema": "NUGS-EMERGENCY-PACK/1",
                "packId": "NUGS-EMERGENCY-LIVE-PACK",
                "temporary": True,
                "status": "MANUAL-DEMO-CANDIDATE",
                "packVersion": "BROWSER-QA-FIXTURE",
                "sourceFileCount": 0,
                "files": [],
                "deployment": {
                    "pages": "CANONICAL-SAME-ORIGIN-ONLY",
                    "url": emergency_url,
                    "blocker": "",
                },
                "qa": {"manualBrowserQa": "PENDING"},
            }
            manifest_bytes = json.dumps(manifest, separators=(",", ":")).encode("utf-8")
            (runtime / "emergency-pack-manifest.json").write_bytes(manifest_bytes)
            (runtime / "health.txt").write_text("status=ok\\n", encoding="utf-8")
            record = {
                "schema": "NUGS-CANONICAL-EMERGENCY-STAGE/1",
                "sourceCommit": "a" * 40,
                "manifestGitBlobSha": git_blob_sha(manifest_bytes),
                "wrapperGitBlobSha": git_blob_sha(wrapper),
                "packVersion": manifest["packVersion"],
                "verifiedRuntimeFiles": 0,
                "manifestEntries": 0,
                "destination": "/emergency/",
            }
            (emergency / "stage-record.json").write_text(json.dumps(record), encoding="utf-8")

            page.reload(wait_until="domcontentloaded")
            page.wait_for_function("document.documentElement.dataset.packSwitcherChecked === 'true'")
            assert switcher.is_visible(), "Switcher should appear after all candidate identity checks pass: " + str(page.evaluate("window.__nuPackSwitcherFailure"))
            assert page.url == base_url

            # A tampered wrapper pin must hide the control again.
            record["wrapperGitBlobSha"] = "0" * 40
            (emergency / "stage-record.json").write_text(json.dumps(record), encoding="utf-8")
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function("document.documentElement.dataset.packSwitcherChecked === 'true'")
            assert switcher.get_attribute("hidden") is not None
            assert page.evaluate("window.__nuPackSwitcherFailure") == "wrapper blob SHA"

            # Restore the exact wrapper pin; the control should reappear.
            record["wrapperGitBlobSha"] = git_blob_sha(wrapper)
            (emergency / "stage-record.json").write_text(json.dumps(record), encoding="utf-8")
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function("document.documentElement.dataset.packSwitcherChecked === 'true'")
            assert switcher.is_visible(), "Switcher should reappear after exact pin restoration."

            # The normal first-visit field guide covers the page until the tester closes it.
            page.locator("#intro").evaluate("(element) => { element.style.display = 'none'; }")

            switcher.click()
            assert switcher.get_attribute("aria-expanded") == "true"
            assert "تأیید ورود" in switcher.inner_text()
            assert page.url == base_url, "First click must only arm confirmation."

            switcher.click()
            page.wait_for_url(emergency_url)
            assert page.title() == "Emergency browser fixture"
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
        shutil.rmtree(emergency, ignore_errors=True)


if __name__ == "__main__":
    main()
