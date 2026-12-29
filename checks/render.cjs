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
      if (!desktop)
        await page.addInitScript(
          () => (window.Android = { called: () => false }),
        );
      await page.goto("http://127.0.0.1:8061/");
      await page.waitForFunction(() => Number.isFinite(x));
      await page.waitForTimeout(750);
      const stats = await page.evaluate(() => {
        const { data } = c.getImageData(0, 0, W, H);
        let visible = 0,
          semi = 0,
          other = 0;
        for (let i = 3; i < data.length; i += 4)
          if (data[i]) {
            visible++;
            if (data[i] < 255) semi++;
            if (
              Math.abs(((i >> 2) % W) - x) > 90 * z ||
              Math.abs(Math.floor((i >> 2) / W) - y) > 120 * z
            )
              other++;
          }
        return [
          visible,
          semi,
          other,
          ...[document.body, document.documentElement, canvas].map(
            (e) => getComputedStyle(e).backgroundColor,
          ),
        ];
      });
      assert.ok(
        stats[0] > 1000 && stats[1] > 50 && stats[2] === 0,
        JSON.stringify(stats),
      );
      assert.ok(stats.slice(3).every((v) => v === "rgba(0, 0, 0, 0)"));
      assert.equal(await page.locator("button:visible").count(), 0);
      if (process.env.PREVIEW_DIR)
        await page.screenshot({
          omitBackground: true,
          path:
            process.env.PREVIEW_DIR +
            (desktop ? "/desktop.png" : "/android.png"),
        });
      // Stroke without holding first. The contextual heart is transient.
      const [sx, sy] = await page.evaluate(() => [x, y - 24]);
      await page.mouse.move(sx, sy);
      await page.mouse.down();
      await page.mouse.move(sx + 24, sy);
      await page.mouse.up();
      assert.ok(["blink", "roll"].includes(await page.evaluate(() => m.a)));
      if (!desktop)
        assert.equal(
          await page.evaluate(() => widgetState()[4]),
          await page.evaluate(() => m.a),
        );
      const openMenu = async () => {
        if (desktop)
          await page.mouse.click(...(await page.evaluate(() => [x, y - 30])), {
            button: "right",
          });
        else {
          await page.mouse.move(35, 90);
          await page.mouse.down();
          await page.waitForTimeout(830);
          await page.mouse.up();
        }
        await page.waitForSelector("dialog[open]", { timeout: 2000 });
      };
      if (desktop) {
        await page.evaluate(() =>
          send("scene", { edge: { left: 50, right: 1400, top: 320 } }),
        );
        await page.waitForFunction(() => Math.abs(y - 320) < 1);
      }
      await openMenu();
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
      await openMenu();
      await page.click("#toy");
      await page.mouse.click(80, 510);
      assert.equal(await page.evaluate(() => m.a), "play");
      await page.evaluate(() => {
        toy = null;
        m.enter("sleep", 10);
      });
      await page.waitForTimeout(600);
      const a = await page.evaluate(() => canvas.toDataURL());
      await page.waitForTimeout(350);
      assert.notEqual(a, await page.evaluate(() => canvas.toDataURL()));
      await page.mouse.click(...(await page.evaluate(() => [x, y - 20])));
      assert.ok(["avoid", "swat"].includes(await page.evaluate(() => m.a)));
      await page.reload();
      assert.equal(await page.evaluate(() => m.s.coat), 2);
      await page.close();
    }
    assert.deepEqual(errors, []);
    console.log(
      "Alpha, hidden controls, animations and gestures passed for both host simulations",
    );
  } finally {
    await browser.close();
  }
})();
