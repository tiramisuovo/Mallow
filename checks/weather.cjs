const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const desktop of [false, true]) {
      const page = await browser.newPage({
        viewport: { width: 420, height: 760 },
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript((d) => {
        window.calls = [];
        const simulate = (op, value) => {
          calls.push([op, value]);
          if (op === "locate") return { latitude: 52.521, longitude: 13.406 };
          if (op === "search")
            return {
              results: [
                {
                  name: "Berlin",
                  country: "Germany",
                  latitude: 52.521,
                  longitude: 13.406,
                },
              ],
            };
          return {
            current: { temperature_2m: 9, weather_code: 61, is_day: 1 },
          };
        };
        if (d)
          window.desktop = {
            bounds() {},
            panel() {},
            on() {},
            weather: simulate,
          };
        else
          window.Android = {
            called: () => false,
            weather(id, op, json) {
              setTimeout(
                () => weatherReply(id, simulate(op, JSON.parse(json))),
                0,
              );
            },
          };
      }, desktop);
      await page.goto("http://127.0.0.1:8061/");
      await page.waitForFunction(() => Number.isFinite(x));
      const gap = await page.evaluate(() => H - floor);
      assert.ok(desktop ? gap < 12 : gap > 48);
      await page.evaluate(() => {
        openSettings();
        $("#piece").value = "window";
        $("#place").click();
      });
      await page.mouse.click(320, 630);
      await page.waitForSelector("#locate", { timeout: 3000 });
      assert.deepEqual(await page.evaluate(() => calls), []);
      await page.click("#locate");
      await page.waitForFunction(() => weatherScene().kind === "rain", null, {
        timeout: 2500,
      });
      assert.deepEqual(await page.evaluate(() => calls[1]), [
        "current",
        { lat: 52.5, lon: 13.4 },
      ]);
      await page.fill("#town", "Berlin");
      await page.click("#searchTown");
      await page.click("#cities");
      await page.click('#choices [data-value="0"]', { timeout: 2500 });
      await page.waitForFunction(
        () => weather?.label.includes("Berlin") && weather.time,
      );
      assert.equal(await page.evaluate(() => widgetState()[12].kind), "rain");
      const pic = await page.evaluate(() => {
        const C = document.createElement("canvas");
        C.width = 900;
        C.height = 470;
        const ctx = C.getContext("2d");
        for (let i = 0; i < 6; i++) {
          const sky = {
            kind: ["clear", "partly", "rain", "snow", "storm", "clear"][i],
            night: i > 3,
          };
          const u = 150 + 300 * (i % 3),
            v = 219 + Math.floor(i / 3) * 230;
          prop(ctx, "window", u, v, 1.8, i * 0.4, false, 1, 0, 0, sky);
          const rig = new Cat(),
            pose = {
              s: m.s,
              face: 1,
              age: 2,
              left: 3,
              t: 1,
              speed: 0,
              a: "roll",
            };
          const off = document.createElement("canvas").getContext("2d");
          rig.draw(off, pose, 0, 0, 1, 1);
          pose.a = "sleep";
          pose.nap = ["curl", "loaf", "tuck", "side", "back", "loaf"][i];
          rig.draw(ctx, pose, u, v - 24, 1.8, 1);
          if (rig.pose.back !== 0) throw Error("inverted");
        }
        return C.toDataURL().split(",")[1];
      });
      fs.writeFileSync("/tmp/weather.png", Buffer.from(pic, "base64"));
      await page.click("#forget");
      assert.equal(await page.evaluate(() => widgetState()[12]), null);
      assert.deepEqual(errors, []);
      console.log(
        desktop ? "desktop" : "mobile",
        "ground gap",
        gap,
        "weather consent, city, device, forgetting and sleep OK",
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
