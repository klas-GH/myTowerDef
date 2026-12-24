"""Full-flow test in a real browser.
Setup: pip install playwright && playwright install chromium
Run:   python e2e_test.py [chromium|firefox|webkit]
"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

BROWSER = sys.argv[1] if len(sys.argv) > 1 else "chromium"
offline = threading.Event()

class Quiet(http.server.SimpleHTTPRequestHandler):
    # "Offline" drops every connection, which behaves the same in all browsers.
    def handle_one_request(self):
        if offline.is_set():
            self.close_connection = True
            return
        super().handle_one_request()
    def log_message(self, *args): pass

root = os.path.dirname(os.path.abspath(__file__))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=root))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{server.server_port}/"
failures, errors = [], []

def check(name, ok):
    print("OK  " if ok else "FAIL", name)
    if not ok: failures.append(name)

# Run a wave to the end without waiting in real time.
FINISH = """() => { for (let i = 0; i < 40000 && mode === 'playing' && waveActive; i++) update(1/60); updateUI(); }"""

def tap_canvas(page, expr):
    x, y = page.evaluate(f"() => {{ const p = {expr}, r = canvas.getBoundingClientRect(); return [r.left + p.x * r.width / W, r.top + p.y * r.height / H]; }}")
    page.mouse.click(x, y)

def shown(page, selector):
    return page.locator(selector).is_visible()

def click(page, selector):
    try:
        # Generous: CI machines without a graphics card draw slowly, WebKit most.
        page.click(selector, timeout=15000)
        return True
    except Exception as error:
        check(f"can click {selector}: {str(error).splitlines()[0]}", False)
        print(str(error)[:2000])  # Playwright's log says what blocked the click.
        return False

def clear_level(page):
    for _ in range(3):
        page.evaluate("() => { coins = 9999; for (const s of spots) if (!towers.some(t => distance(t, s) < 1)) { selectedTowerType = 'cannon'; placeTower(s.x, s.y); } towers.forEach(t => { selectedTower = t; upgradeTower(); upgradeTower(); }); selectedTower = null; closeAllPanels && closeAllPanels(); }".replace("closeAllPanels && closeAllPanels();", ""))
        click(page, "#startBtn")
        page.evaluate(FINISH)

with sync_playwright() as p:
    print("browser:", BROWSER)
    browser = getattr(p, BROWSER).launch()
    for width, height in [(390, 844), (360, 640), (1366, 768)]:
        print(f"--- {width}x{height}")
        context = browser.new_context(viewport={"width": width, "height": height})
        page = context.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: m.type == "error" and errors.append(m.text))
        page.goto(URL)
        page.wait_for_timeout(600)

        tap_canvas(page, "spots[0]")
        check("tapping a pad opens the tower menu", shown(page, "#towerPicker"))
        click(page, "#towerPicker button[data-type=archer]")
        check("choosing a tower builds it", page.evaluate("towers.length === 1 && coins === 30"))
        tap_canvas(page, "towers[0]")
        check("tapping a tower shows Sell", shown(page, "#sellBtn"))
        click(page, "#panelClose")

        click(page, "#startBtn")
        click(page, "#pauseBtn")
        before = page.evaluate("JSON.stringify(enemies.map(e => e.x))")
        page.wait_for_timeout(300)
        check("pause freezes enemies", before == page.evaluate("JSON.stringify(enemies.map(e => e.x))"))
        click(page, "#pauseBtn")
        click(page, "#restartBtn")

        for panel, close in [("#campaignBtn", "#campaignClose"), ("#challengeBtn", "#challengeClose"), ("#settingsBtn", "#settingsClose")]:
            click(page, panel)
            check(f"{panel} opens", shown(page, close))
            covers = page.evaluate("""(id) => { const r = canvas.getBoundingClientRect();
              const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              return !!top.closest(id); }""", panel.replace("Btn", "Panel") if panel != "#settingsBtn" else ".panel-overlay, [id^=settings], [class*=settings]")
            check(f"{panel} opens over the game", covers)
            click(page, close)

        check("bottom hint is not cut off", page.evaluate("(() => { const h = document.querySelector('.hint'); return h.scrollWidth <= h.clientWidth; })()"))

        for panel, close in [("#campaignBtn", "#campaignClose"), ("#challengeBtn", "#challengeClose"), ("#settingsBtn", "#settingsClose")]:
            page.evaluate("reset()")
            click(page, "#startBtn")
            click(page, panel)
            snapshot = "JSON.stringify([spawned, enemies.map(e => e.x + e.y), lives])"
            before = page.evaluate(snapshot)
            page.wait_for_timeout(1200)
            check(f"{panel}: wave waits while the screen is open", before == page.evaluate(snapshot))
            click(page, close)
            page.wait_for_timeout(1200)
            check(f"{panel}: wave resumes after closing", before != page.evaluate(snapshot))
            page.evaluate("reset()")
            click(page, panel)
            page.evaluate("document.activeElement.blur()")
            page.keyboard.press("Space")
            check(f"{panel}: Space cannot start a hidden wave", not page.evaluate("waveActive"))
            page.keyboard.press("Escape")
            check(f"{panel}: Escape closes it", not shown(page, close))
            if shown(page, close): click(page, close)
        page.evaluate("reset()")
        check("wave panel hides enemy types that are not coming", " 0" not in page.inner_text("#wavePreview").replace("\n", " | "))

        clear_level(page)
        check("level 1 can be completed", page.evaluate("mode === 'won'"))
        page.reload(); page.wait_for_timeout(600)
        check("progress survives a reload (level 2)", page.evaluate("currentLevel === 2"))

        page.evaluate("() => { startWave(); lives = 0; update(0.01); }")
        check("defeat shows the game over box", shown(page, "#gameOverRestart"))
        click(page, "#gameOverRestart")
        check("restart after defeat is ready", page.evaluate("mode === 'ready' && lives === 6"))
        page.evaluate("() => { startWave(); lives = 0; update(0.01); }")
        page.keyboard.press("r")
        check("R closes the game over box", not shown(page, "#gameOverRestart"))
        page.evaluate("() => { startChallenge('last_stand'); startWave(); lives = 0; update(0.01); }")
        page.keyboard.press("r")
        check("R closes the challenge result", not shown(page, "#challengeContinue"))

        click(page, "#challengeBtn")
        click(page, ".challenge-card:not(.locked) button, .challenge-card:not(.locked)")
        check("a challenge starts from its card", page.evaluate("challengeMode"))
        check("Quit challenge is visible", shown(page, "#challengeQuit"))
        click(page, "#challengeQuit")
        check("quit returns to level 2", page.evaluate("!challengeMode && currentLevel === 2"))

        page.evaluate("() => { currentLevel = MAX_LEVEL; reset(); }")
        clear_level(page)
        check("finishing level 12 shows the round notice", shown(page, "#roundContinue"))
        click(page, "#roundContinue")
        check("round 2 starts at level 1", page.evaluate("currentRun === 2 && currentLevel === 1"))

        click(page, "#settingsBtn")
        page.evaluate("document.getElementById('motionToggle').click()")
        page.reload(); page.wait_for_timeout(600)
        check("settings survive a reload", page.evaluate("settings.reducedMotion === true"))
        click(page, "#settingsBtn")
        click(page, "#resetProgressBtn"); click(page, "#resetConfirmYes")
        check("reset progress returns to round 1 level 1", page.evaluate("currentRun === 1 && currentLevel === 1"))
        page.wait_for_timeout(3500)
        check("no install popup covers the controls", page.locator("#installBanner").count() == 0)
        check("no sideways scrolling", page.evaluate("document.documentElement.scrollWidth <= innerWidth"))

        page.goto(URL); page.evaluate("() => navigator.serviceWorker.ready.then(() => 1)")
        page.wait_for_timeout(800)
        offline.set()
        try:
            page.reload(); page.wait_for_timeout(600)
            check("game loads offline", page.evaluate("typeof spots !== 'undefined' && spots.length > 0"))
        except Exception:
            check("game loads offline", False)
        offline.clear()
        context.close()
    print("--- finger taps")
    for width, height in [(390, 844), (360, 640), (820, 1180)]:
        context = browser.new_context(viewport={"width": width, "height": height}, has_touch=True)
        page = context.new_page()
        page.goto(URL); page.wait_for_timeout(600)
        def finger(expr):
            x, y = page.evaluate(f"() => {{ const p = {expr}, r = canvas.getBoundingClientRect(); return [r.left + p.x * r.width / W, r.top + p.y * r.height / H]; }}")
            page.touchscreen.tap(x, y); page.wait_for_timeout(400)
        clean = True
        for i in range(page.evaluate("spots.length")):
            page.evaluate("() => { hidePanel(); closeBuildMenu(); reset(); coins = 999; }")
            finger(f"spots[{i}]")
            clean = clean and shown(page, "#towerPicker") and page.evaluate("towers.length === 0")
            page.evaluate(f"() => {{ closeBuildMenu(); selectedTowerType = 'archer'; placeTower(spots[{i}].x, spots[{i}].y); }}")
            finger("towers[0]")
            clean = clean and shown(page, "#sellBtn") and page.evaluate("towers.length === 1 && towers[0].level === 1 && towers[0].targeting === 'first'")
        page.evaluate("() => { coins = 999; }")
        page.locator("#targetingPicker button").nth(1).tap()
        check("changing the target keeps the tower menu open", shown(page, "#sellBtn"))
        page.touchscreen.tap(5, 5); page.wait_for_timeout(400)
        check("a tap outside closes it and opens nothing else", not shown(page, "#sellBtn") and not shown(page, "#towerPicker"))
        page.evaluate("() => { hidePanel(); closeBuildMenu(); reset(); coins = 999; selectedTowerType = 'archer'; placeTower(spots[0].x, spots[0].y); }")
        edges = True
        for dx, dy in [(0, -22), (0, 22), (-22, 0), (22, 0), (15, 15)]:
            page.evaluate("() => { hidePanel(); closeBuildMenu(); selectedTower = null; }")
            finger(f"({{ x: spots[0].x + {dx}, y: spots[0].y + {dy} }})")
            edges = edges and shown(page, "#sellBtn") and not shown(page, "#towerPicker")
        check(f"a tap on the edge of a tower opens its upgrade menu ({width}x{height})", edges)
        page.evaluate("() => { hidePanel(); closeBuildMenu(); }")
        check(f"a tap on a pad or tower only opens its menu ({width}x{height})", clean)
        context.close()
    print("--- install button")
    offer = """() => { window.prompted = 0; const e = new Event('beforeinstallprompt', { cancelable: true });
      e.prompt = () => { window.prompted++; }; window.dispatchEvent(e); }"""
    page = browser.new_page(viewport={"width": 360, "height": 640})
    page.goto(URL); page.wait_for_timeout(600)
    check("no install button before the browser offers it", not shown(page, "#installHeaderBtn"))
    page.evaluate(offer)
    check("install button appears when offered", shown(page, "#installHeaderBtn"))
    box = page.locator("#settingsBtn").bounding_box()
    check("header still fits a small phone", box["x"] + box["width"] <= 360)
    click(page, "#installHeaderBtn")
    check("it opens the browser's install prompt once", page.evaluate("prompted === 1"))
    check("it hides after use", not shown(page, "#installHeaderBtn"))
    page.evaluate(offer); page.evaluate("window.dispatchEvent(new Event('appinstalled'))")
    check("it hides once installed", not shown(page, "#installHeaderBtn"))
    iphone = browser.new_page(user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1")
    iphone.goto(URL); iphone.wait_for_timeout(600)
    click(iphone, "#installHeaderBtn")
    check("iPhone shows the manual steps", "Add to Home Screen" in iphone.inner_text("#status"))
    browser.close()
server.shutdown()
check("no page errors " + str(errors[:3] if errors else ""), not errors)
print(f"{len(failures)} failures")
raise SystemExit(1 if failures else 0)
