# Explore (region) page checks for Grant's E1 and panel work, on the combined build.
# Usage: python tests/explore_flows.py <screenshot-dir>   (dev server on :5177)
import sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:5177/"
OUT = sys.argv[1] if len(sys.argv) > 1 else "."
NOAA_LIVE = "pacioos.hawaii.edu"
results, errors, requests = [], [], []

def check(name, cond, extra=""):
    results.append(("PASS" if cond else "FAIL", name, extra))

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("request", lambda r: requests.append(r.url))
    pg.goto(URL + "#/")
    pg.wait_for_selector("#load-screen.hide", state="attached", timeout=20000)
    pg.wait_for_timeout(1500)

    # Cane Bay, St Croix (site 8554), October 2005: the project's reference survey.
    rid = pg.evaluate("(() => { const S = APP.D.sites, i = S.id.indexOf(8554); return S.region[i]; })()")
    pg.evaluate(f"APP.selectRegion({rid}, 2005*12+9, 0)")
    pg.wait_for_timeout(2500)
    check("region opens in region mode", "region" in pg.evaluate("document.getElementById('app').className"))
    check("precomputed file for the region is requested", any(f"/data/noaa/r{rid}.json" in u for u in requests), f"r{rid}.json")

    live_before = sum(NOAA_LIVE in u for u in requests)
    pg.evaluate("APP.openSiteById(8554)")
    pg.wait_for_timeout(2500)
    panel = pg.inner_text("#dbody")
    check("panel opens for the survey", len(panel) > 50, panel[:80])
    # Named sites show the Sample ID in brackets, e.g. "CANE BAY (10327770)"; unnamed ones "Reef Check #10323886".
    check("panel shows a Sample ID", bool(__import__("re").search(r"\(\d{5,}\)|#\d{5,}", panel)), panel[:120])
    check("no '%' in the panel", "%" not in panel)
    check("temperature chart drawn in the panel", pg.evaluate("!!document.querySelector('#dbody svg:not(.coral)')"))
    check("no live NOAA call for the daily chart", sum(NOAA_LIVE in u for u in requests) == live_before,
          [u for u in requests if NOAA_LIVE in u][-2:])
    check("ring marks the selected dot", pg.evaluate("!!document.querySelector('.maplibregl-marker.selring')"))
    pg.screenshot(path=f"{OUT}/explore-cane-bay.png")

    pg.keyboard.press("Escape"); pg.wait_for_timeout(600)
    check("closing the panel removes the ring", not pg.evaluate("!!document.querySelector('.maplibregl-marker.selring')"))

    # Homepage and guide still work after visiting a region.
    pg.click("nav .logo"); pg.wait_for_timeout(1500)
    check("logo returns to the homepage", "global" in pg.evaluate("document.getElementById('app').className"))
    check("homepage bubbles drawn", pg.evaluate("document.querySelectorAll('.rb').length") > 10)
    b.close()

for r in results:
    print(*r[:2], "" if r[0] == "PASS" else r[2])
print("page errors:", errors or "none")
