# User-flow tests for the "How to read the map" page. Run against the dev server.
import sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:5177/"
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/lmcdp"
results, errors = [], []

def check(name, cond, extra=""):
    results.append(("PASS" if cond else "FAIL", name, extra))

def settle(pg):
    """Wait for a page change to finish: the wave (src/transition.js) or the map flight."""
    pg.wait_for_timeout(120)
    pg.wait_for_function("""!document.querySelector('.wave.on') && !document.querySelector('#app.leaving, #app.entering')
      && !(window.APP && APP.map && APP.map.isMoving())""", timeout=8000)
    pg.wait_for_timeout(300)

def state(pg):
    return pg.evaluate("""() => ({
      hash: location.hash,
      guide: !document.getElementById('guide').hidden,
      mapShown: getComputedStyle(document.getElementById('app')).display !== 'none',
      learnShown: getComputedStyle(document.getElementById('learn')).display !== 'none',
      current: document.getElementById('guide-link').getAttribute('aria-current'),
      focus: document.activeElement && document.activeElement.id,
      y: Math.round(scrollY), mode: document.getElementById('app').className })""")

def fresh(p, hash="#/", w=1440, h=900):
    pg = p.new_page(viewport={"width": w, "height": h})
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(URL + hash)
    pg.wait_for_load_state("load")
    pg.wait_for_selector("#load-screen.hide", state="attached", timeout=20000)
    pg.wait_for_timeout(1500)
    return pg

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    p = b

    # A. Nav tab -> guide -> "Back to map"
    pg = fresh(p)
    t0 = pg.evaluate("performance.now()")
    pg.click("#guide-link"); pg.wait_for_timeout(150)
    check("A guide opens behind the wave", pg.evaluate("!!document.querySelector('.wave.on')"))
    pg.wait_for_function("!document.querySelector('.wave.on')", timeout=8000)
    took = pg.evaluate("performance.now()") - t0
    check("A wave is slow and gentle (1.6 to 2.6 s)", 1600 <= took <= 2600, round(took))
    pg.wait_for_timeout(300)
    s = state(pg)
    check("A nav tab opens guide", s["guide"] and s["hash"] == "#/guide" and not s["mapShown"] and not s["learnShown"], s)
    check("A tab marked current, heading focused", s["current"] == "page" and s["focus"] == "guide-h", s)
    pg.screenshot(path=f"{OUT}/flow-guide-top.png")
    pg.click(".gd-top .gd-back"); settle(pg)
    s = state(pg)
    check("A Back to map returns to homepage", not s["guide"] and s["mapShown"] and s["hash"] in ("#/", "") and s["current"] is None, s)
    pg.close()

    # B. Learn More CTA link -> guide -> browser Back restores scroll position
    pg = fresh(p)
    pg.evaluate("document.querySelector('.sc-go').scrollIntoView()"); pg.wait_for_timeout(1500)
    y0 = pg.evaluate("Math.round(scrollY)")
    bb = pg.locator(".go-2").bounding_box()  # click in place, as a person would (pg.click scrolls first)
    pg.mouse.click(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); settle(pg)
    s = state(pg)
    check("B Learn More link opens guide at top", s["guide"] and s["y"] == 0, s)
    pg.go_back(); settle(pg)
    s = state(pg)
    check("B browser Back returns to same scroll spot", not s["guide"] and abs(s["y"] - y0) < 5, f"y0={y0} {s}")
    pg.go_forward(); settle(pg)
    check("B browser Forward reopens guide", state(pg)["guide"])
    pg.close()

    # C. Homepage legend link
    pg = fresh(p)
    pg.click(".gnote-link"); settle(pg)
    check("C legend link opens guide", state(pg)["guide"])
    pg.click(".gd-end .gd-go"); settle(pg)
    check("C bottom Back to map returns", not state(pg)["guide"] and state(pg)["mapShown"])
    pg.close()

    # D. From a region page: guide -> Back keeps the same region view
    pg = fresh(p)
    pg.evaluate("window.APP.selectRegion(42, 2005*12+9, 0)"); pg.wait_for_timeout(2500)
    h0 = state(pg)["hash"]
    pg.click("#guide-link"); settle(pg)
    back_href = pg.get_attribute(".gd-top .gd-back", "href")
    pg.click(".gd-top .gd-back"); settle(pg)
    s = state(pg)
    check("D region -> guide -> back keeps region", s["hash"] == h0 and "region" in s["mode"] and not s["guide"], f"h0={h0} href={back_href} {s}")
    pg.screenshot(path=f"{OUT}/flow-region-after-back.png")
    pg.close()

    # E. Direct visit to #/guide, then Back to map
    pg = fresh(p, "#/guide")
    s = state(pg)
    check("E direct link shows guide", s["guide"] and not s["mapShown"], s)
    pg.click(".gd-top .gd-back"); settle(pg)
    s = state(pg)
    check("E Back to map goes to homepage", not s["guide"] and s["mapShown"] and s["hash"] == "#/", s)
    pg.close()

    # F. Logo from the guide goes home
    pg = fresh(p, "#/guide")
    pg.click("nav .logo"); settle(pg)
    s = state(pg)
    check("F logo closes guide and goes home", not s["guide"] and s["mapShown"], s)
    pg.close()

    # G. Keyboard: from the focused heading, Shift+Tab reaches Back to map
    pg = fresh(p, "#/guide")
    pg.click("#guide-link"); pg.wait_for_timeout(200)
    pg.focus("#guide-h"); pg.keyboard.press("Shift+Tab")
    f = pg.evaluate("document.activeElement.textContent.trim()")
    check("G Shift+Tab from heading lands on Back to map", f == "Back to map", f)
    pg.close()

    # H. Step-through: Previous/Next and clicking a step change it; hover does not
    pg = fresh(p, "#/guide")
    sel = lambda: pg.evaluate("[...document.querySelectorAll('.gd-world .gd-step')].findIndex(li=>li.classList.contains('on'))+1")
    hi = lambda: pg.evaluate("document.querySelector('.gd-world-svg').dataset.hi")
    check("H starts on step 1, diagram matches", sel() == 1 and hi() == "1", (sel(), hi()))
    check("H Previous disabled on step 1", pg.is_disabled(".gd-world .gd-prev"))
    check("H current step marked for screen readers", pg.get_attribute(".gd-world .gd-step.on", "aria-current") == "step")
    pg.hover(".gd-world .gd-step[data-k='4']"); pg.wait_for_timeout(200)
    check("H hovering a step does not change it", sel() == 1)
    say = lambda: pg.inner_text(".gd-world .gd-say")
    check("H a plain line sums up step 1", "One bubble" in say(), say())
    pg.click(".gd-world-svg .bd[data-k='2']", force=True); pg.wait_for_timeout(200)
    check("H clicking a diagram marker does not change it", sel() == 1)
    pg.click(".gd-world .gd-next"); pg.wait_for_timeout(150)
    n_mid = pg.text_content(".gd-world-svg .num")
    check("H Next goes to step 2", sel() == 2 and hi() == "2" and pg.inner_text(".gd-world .gd-count") == "Step 2 of 5")
    check("H step 2 counts the number up to 70", n_mid != "70" and int(n_mid) < 70, n_mid)
    pg.wait_for_timeout(1400)
    check("H and ends on 70", pg.text_content(".gd-world-svg .num") == "70")
    check("H the plain line follows the step", "70 = surveys" in say(), say())
    pg.click(".gd-world .gd-step[data-k='1'] button"); pg.wait_for_timeout(200)
    check("H clicking a step jumps to it", sel() == 1 and hi() == "1")
    pg.click(".gd-world .gd-next")
    for _ in range(3): pg.click(".gd-world .gd-next")
    check("H Next reaches step 5 and is then disabled", sel() == 5 and pg.is_disabled(".gd-world .gd-next"))
    pg.wait_for_timeout(1500)
    check("H other steps' parts stay faded after their animations (bubble on step 5)",
          pg.evaluate("s => getComputedStyle(document.querySelector(s)).opacity", '.gd-world-svg .p[data-k="1"]') == "0.2")
    pg.click(".gd-world .gd-prev"); check("H Previous goes back to step 4", sel() == 4 and hi() == "4")
    pg.mouse.move(5, 5); pg.wait_for_timeout(500)  # let the highlight finish fading in
    pg.screenshot(path=f"{OUT}/1440-guide-step4.png")
    pg.close()
    # Phone: tapping Next repeatedly, the button never leaves the screen
    pg = b.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(URL + "#/guide"); pg.wait_for_selector("#load-screen.hide", state="attached"); pg.wait_for_timeout(1200)
    pg.evaluate("document.querySelector('.gd-world .gd-steps').scrollIntoView()"); pg.wait_for_timeout(300)
    ok = True
    for _ in range(4):
        bb = pg.locator(".gd-world .gd-next").bounding_box()
        ok = ok and 0 <= bb["y"] and bb["y"] + bb["height"] <= 844
        pg.touchscreen.tap(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); pg.wait_for_timeout(900)
    vis = pg.evaluate("""() => { const s = document.querySelector('.gd-world .gd-step.on').getBoundingClientRect(),
      f = document.querySelector('.gd-world .gd-fig').getBoundingClientRect(); return s.top >= f.bottom - 2 && s.bottom <= innerHeight }""")
    check("H phone: four Next taps reach step 5, Next always on screen, step visible", ok and vis and pg.inner_text(".gd-world .gd-count") == "Step 5 of 5")
    pg.close()

    # R. Learn More animations replay after visiting a region or the guide
    pg = fresh(p)
    op = lambda sel: float(pg.evaluate(f"getComputedStyle(document.querySelector('{sel}')).opacity"))
    TX = ".sc-data .tx"
    check("R before scrolling, a lower paragraph is hidden, waiting to animate", op(TX) < 0.05, op(TX))
    pg.evaluate(f"document.querySelector('{TX}').scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(1800)
    check("R scrolling to it plays its animation", op(TX) > 0.95, op(TX))
    pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(400)
    pg.evaluate("[...document.querySelectorAll('.rb')].sort((a,b)=>b.offsetWidth-a.offsetWidth)[0].click()"); settle(pg)
    pg.click("#zworld"); settle(pg); pg.wait_for_timeout(400)
    check("R back from a region, it is rewound", op(TX) < 0.05, op(TX))
    pg.evaluate(f"document.querySelector('{TX}').scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(1800)
    check("R and plays again when scrolled to", op(TX) > 0.95, op(TX))
    # From the last screen to the guide and back: the page returns to the same
    # spot, and what is on screen animates in again straight away.
    pg.evaluate("document.querySelector('.sc-go').scrollIntoView()"); pg.wait_for_timeout(1800)
    bb = pg.locator(".go-2").bounding_box(); pg.mouse.click(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); settle(pg)
    pg.go_back(); settle(pg); pg.wait_for_timeout(1500)
    check("R back from the guide, the on-screen text has animated in again", op(".sc-go .tx") > 0.95, op(".sc-go .tx"))
    pg.close()

    # Screens: guide at three widths, hover state, Learn More scenes
    for w, h in ((1280, 800), (1440, 900), (1920, 1080)):
        pg = fresh(p, "#/guide", w, h)
        pg.screenshot(path=f"{OUT}/{w}-guide.png")
        pg.evaluate("document.querySelector('.gd-region').scrollIntoView()"); pg.wait_for_timeout(300)
        pg.screenshot(path=f"{OUT}/{w}-guide-region.png")
        if w == 1440:
            pg.evaluate("scrollTo(0,0)"); pg.hover(".gd-world .gd-step[data-k='3']"); pg.wait_for_timeout(400)
            pg.screenshot(path=f"{OUT}/1440-guide-hover.png")
        pg.goto(URL + "#/"); pg.wait_for_timeout(2500)
        pg.screenshot(path=f"{OUT}/{w}-home.png")
        for c in ("corals", "white", "life", "data", "go"):
            pg.evaluate(f"""(async()=>{{const t=document.querySelector('.sc-{c}');const top=t.getBoundingClientRect().top+scrollY;
              while(Math.abs(scrollY-top)>2){{scrollBy(0,Math.sign(top-scrollY)*Math.min(Math.abs(top-scrollY),300));await new Promise(r=>setTimeout(r,40))}}}})()""")
            pg.wait_for_timeout(2200)
            pg.screenshot(path=f"{OUT}/{w}-{c}.png")
        pct = pg.evaluate("document.body.innerText.includes('%')")
        check(f"{w} no % on page", not pct)
        pg.close()
    b.close()

for r in results: print(*r[:2], "" if r[0] == "PASS" else r[2])
print("page errors:", errors or "none")
