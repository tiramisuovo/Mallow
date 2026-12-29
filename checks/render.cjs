const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const errors = [];
    for (const desktop of [false, true]) {
      const page = await browser.newPage({
        viewport: desktop
          ? { width: 1440, height: 900 }
          : { width: 390, height: 760 },
      });
      page.on("pageerror", (e) => errors.push(e));
      if (desktop)
        await page.addInitScript(() => {
          window.desktop = {
            bounds: (b) => (window.box = b),
            on: (cb) => (window.send = cb),
            panel: () => {},
          };
        });
      await page.goto("http://127.0.0.1:8061/");
      await page.waitForFunction(() => Number.isFinite(x));
      if (desktop) {
        await page.evaluate(() =>
          send("scene", { edge: { left: 50, right: 1400, top: 320 } }),
        );
        await page.waitForFunction(() => Math.abs(y - 320) < 1);
        await page.evaluate(() => send("settings"));
      } else {
        const sizes = await page.evaluate(() =>
          widgetScenes().map((s) => s.length),
        );
        assert.equal(sizes.length, 4);
        assert.ok(sizes.every((n) => n > 5000));
        await page.click("#prefs");
      }
      await page.selectOption("#coat", { index: 2 });
      await page.click("#done");
      assert.equal(await page.evaluate(() => m.s.coat), 2);
      const [cx, cy] = await page.evaluate(() => [x, y - 30]);
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.waitForTimeout(550);
      await page.mouse.move(cx + 60, cy - 90);
      assert.equal(await page.evaluate(() => m.a), "held");
      await page.mouse.up();
      if (desktop) await page.evaluate(() => send("toy"));
      else await page.click("#toy");
      await page.mouse.click(80, 510);
      assert.equal(await page.evaluate(() => m.a), "play");
      await page.reload();
      assert.equal(await page.evaluate(() => m.s.coat), 2);
      await page.close();
    }
    assert.deepEqual(errors, []);
    console.log("Room and mocked desktop checks passed");
  } finally {
    await browser.close();
  }
})();
