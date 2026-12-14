# Explore (region) page checks for Grant's E1 and panel work, on the combined build.
# Usage: python tests/explore_flows.py <screenshot-dir>   (dev server on :5177)
import sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:5177/"
OUT = sys.argv[1] if len(sys.argv) > 1 else "."
NOAA_LIVE = "pacioos.hawaii.edu"
results, errors, requests = [], [], []

def settle(pg):
    """Wait for a page change to finish: the wave (src/transition.js) or the map flight."""
    pg.wait_for_timeout(120)
    pg.wait_for_function("""!document.querySelector('.wave.on') && !document.querySelector('#app.leaving, #app.entering')
      && !(window.APP && APP.map && APP.map.isMoving())""", timeout=8000)
    pg.wait_for_timeout(300)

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

    # Clicking a homepage bubble zooms into its region (no wave): the homepage
    # cards fade out, then the map flies in.
    z0 = pg.evaluate("APP.map.getZoom()")
    pg.evaluate("[...document.querySelectorAll('.rb')].sort((a,b)=>b.offsetWidth-a.offsetWidth)[0].click()")
    pg.wait_for_timeout(120)
    check("bubble click fades the homepage cards out", pg.evaluate("document.getElementById('app').classList.contains('leaving')"))
    pg.wait_for_timeout(500)
    check("then the map flies in, with no wave", pg.evaluate("APP.map.isMoving()") and not pg.evaluate("!!document.querySelector('.wave.on')"))
    settle(pg)
    z1 = pg.evaluate("APP.map.getZoom()")
    check("lands on the region page, zoomed in", "region" in pg.evaluate("document.getElementById('app').className") and z1 > z0 + 1, (z0, z1))
    check("survey data faded back in", pg.evaluate("APP.map.getPaintProperty('cur', 'circle-opacity')") == 1)
    # World button zooms back out (no wave).
    pg.click("#zworld"); pg.wait_for_timeout(500)
    check("World button flies back out, with no wave", pg.evaluate("APP.map.isMoving()") and not pg.evaluate("!!document.querySelector('.wave.on')"))
    settle(pg)
    check("lands on the homepage, zoomed out", "global" in pg.evaluate("document.getElementById('app').className") and pg.evaluate("APP.map.getZoom()") < z1 - 1)
    # Back to Global View does the same.
    pg.evaluate("[...document.querySelectorAll('.rb')].sort((a,b)=>b.offsetWidth-a.offsetWidth)[0].click()"); settle(pg)
    pg.click("#back"); pg.wait_for_timeout(500)
    check("Back to Global View flies out, with no wave", pg.evaluate("APP.map.isMoving()") and not pg.evaluate("!!document.querySelector('.wave.on')"))
    settle(pg)
    check("and lands on the homepage", "global" in pg.evaluate("document.getElementById('app').className"))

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

    # Hover: a grouped circle lifts slightly with a black outline.
    box = lambda: pg.evaluate("(() => { const r = document.querySelectorAll('.maplibregl-marker.cl')[0].getBoundingClientRect(); return [r.x, r.y, r.width]; })()")
    b0 = box()
    pg.mouse.move(b0[0] + b0[2] / 2, b0[1] + b0[2] / 2); pg.wait_for_timeout(300)
    check("hovering a grouped circle outlines it", "rgb(10, 10, 10)" in pg.evaluate("getComputedStyle(document.querySelectorAll('.maplibregl-marker.cl')[0]).boxShadow"))
    check("the grouped circle stays put under the pointer (no jump)", box() == b0 and pg.evaluate("!!document.querySelector('.maplibregl-marker.cl:hover')"), (b0, box()))
    # Homepage-style bubbles are not on this page, but grouped circles must not flicker: hold for a while.
    pg.wait_for_timeout(600)
    check("hover holds steady", pg.evaluate("!!document.querySelector('.maplibregl-marker.cl:hover')"))
    pg.screenshot(path=f"{OUT}/explore-hover-group.png")
    pg.mouse.move(5, 300)

    # Hover: a single survey dot grows and gets a black outline (map feature state).
    # Centre on a dot that holds a single survey (circles hold more than one).
    # Oct 2005 here has repeat surveys everywhere, so step back month by month
    # until a single-survey dot exists.
    pg.evaluate("""(() => { const k0 = APP.ym; for (let k = k0; k > k0 - 120; k--) { APP.setMonth(k); if (APP.groups.some(g => g.n === 1)) break; } })()""")
    pg.wait_for_timeout(800)
    pg.evaluate("(() => { const g = APP.groups.find(g => g.n === 1); APP.map.jumpTo({ center: [g.lon, g.lat], zoom: APP.map.getZoom() + 1 }); })()")
    pg.wait_for_timeout(1500)
    pt = pg.evaluate("""(() => { const m = APP.map, f = m.queryRenderedFeatures({ layers: ['cur'] })[0];
      if (!f) return null; const p = m.project(f.geometry.coordinates), r = m.getContainer().getBoundingClientRect();
      return { x: r.left + p.x, y: r.top + p.y, gi: f.properties.gi }; })()""")
    if pt:
        pg.mouse.move(pt["x"], pt["y"]); pg.wait_for_timeout(250)
        check("hovering a survey dot highlights it", pg.evaluate(f"!!APP.map.getFeatureState({{ source: 'cur', id: {pt['gi']} }}).hover"))
        pg.screenshot(path=f"{OUT}/explore-hover-dot.png", clip={"x": pt["x"] - 90, "y": pt["y"] - 60, "width": 180, "height": 120})
        pg.mouse.move(5, 300); pg.wait_for_timeout(250)
        check("moving away removes the highlight", not pg.evaluate(f"!!APP.map.getFeatureState({{ source: 'cur', id: {pt['gi']} }}).hover"))
    else:
        check("a single survey dot is on screen to hover", False)

    # Homepage and guide still work after visiting a region.
    pg.click("nav .logo"); settle(pg)
    check("logo returns to the homepage", "global" in pg.evaluate("document.getElementById('app').className"))
    check("homepage bubbles drawn", pg.evaluate("document.querySelectorAll('.rb').length") > 10)
    b.close()

for r in results:
    print(*r[:2], "" if r[0] == "PASS" else r[2])
print("page errors:", errors or "none")
