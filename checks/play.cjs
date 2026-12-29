const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const desktop of [false, true]) {
      const p = await browser.newPage({
        viewport: { width: 620, height: 420 },
        hasTouch: !desktop,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript((desktop) => {
        if (desktop)
          window.desktop = {
            on: (cb) => (window.send = cb),
            bounds: () => {},
            panel: () => {},
          };
        else window.Android = { called: () => false };
      }, desktop);
      await p.goto("http://127.0.0.1:8061/");
      await p.waitForFunction(() => Number.isFinite(x));
      const menu = async () => {
        if (desktop) await p.evaluate(() => send("settings"));
        else {
          await p.mouse.move(20, 45);
          await p.mouse.down();
          await p.waitForTimeout(810);
          await p.mouse.up();
        }
        await p.waitForSelector("dialog[open]", { timeout: 2000 });
      };
      await menu();
      await p.click("#fps");
      await p.click('#choices [data-value="60"]', { timeout: 2500 });
      await p.click("#space");
      await p.click('#choices [data-value="large"]', { timeout: 2500 });
      if (desktop) await p.click("#pace");
      else await p.tap("#pace");
      await p.click('#choices [data-value="1.4"]', { timeout: 2500 });
      if (desktop) await p.click("#activity");
      else await p.tap("#activity");
      await p.click('#choices [data-value="0.5"]', { timeout: 2500 });
      await p.click("summary:visible");
      await p.click("#piece");
      await p.click('#choices [data-value="shelf"]', { timeout: 2500 });
      await p.click("#place");
      await p.mouse.click(520, 275);
      assert.equal(await p.evaluate(() => world.item.kind), "shelf");
      const before = await p.evaluate(() => pinned);
      await p.mouse.move(520, 275);
      await p.mouse.down();
      await p.mouse.move(560, 210, { steps: 6 });
      await p.mouse.up();
      const after = await p.evaluate(() => pinned);
      assert.ok(after.x > before.x && after.height > before.height);
      await p.reload();
      await p.waitForFunction(() => Number.isFinite(x));
      assert.equal(await p.evaluate(() => world.item.kind), "shelf");
      assert.deepEqual(await p.evaluate(() => pinned), after);
      assert.deepEqual(
        await p.evaluate(() => widgetState().slice(13, 15)),
        [1.4, 0.5],
      );
      await p.mouse.click(560, 210);
      const result = await p.evaluate(() => {
        let airborne = false;
        for (let i = 0; i < 150; i++) {
          frame(last + 50);
          if (motion.flight) airborne = true;
        }
        return {
          airborne,
          seat: motion.support?.kind,
          h: motion.h,
          top: world.item.height,
        };
      });
      assert.equal(result.seat, "shelf");
      assert.ok(result.airborne && Math.abs(result.h - result.top) < 1);
      await menu();
      await p.click("#feed");
      const meal = await p.evaluate(() => {
        frame(last + 50);
        const eating = m.a;
        for (let i = 0; i < 84; i++) frame(last + 50);
        return [eating, m.a];
      });
      assert.deepEqual(meal, ["eat", "blink"]);
      await menu();
      await p.click("summary:visible");
      await p.click("#clear");
      await menu();
      await p.click("#fly");
      const chase = await p.evaluate(() => {
        const e = world.event;
        Object.assign(e, {
          reverse: false,
          returns: true,
          seed: 1.8,
          duration: 12,
        });
        let min = 1,
          max = 0,
          jumps = 0,
          previous = false;
        for (let i = 0; i < 260; i++) {
          frame(last + 50);
          min = Math.min(min, e.level);
          max = Math.max(max, e.level);
          if (motion.flight && !previous) jumps++;
          previous = !!motion.flight;
        }
        return { min, max, jumps, cleared: world.item === null };
      });
      assert.ok(
        chase.jumps > 0 &&
          chase.max - chase.min > 0.3 &&
          chase.max < 0.79 &&
          chase.cleared,
        JSON.stringify(chase),
      );
      await menu();
      await p.click("#mouseToy");
      await p.evaluate(() => frame(last + 50));
      await p.waitForFunction(
        () => m.tracking?.kind === "mouse" && m.tracking.pursue,
        null,
        { timeout: 3000 },
      );
      assert.deepEqual(errors, []);
      console.log(desktop ? "Desktop" : "Android", result, meal, chase);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
