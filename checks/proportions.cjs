const { chromium } = require("playwright");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:8061/");
    const image = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 1140;
      c.height = 648;
      const ctx = c.getContext("2d");
      for (let coat = 0; coat < 3; coat++) {
        ["sit", "walk", "stretch", "sleep"].forEach((a, i) => {
          const rig = new Cat();
          const pose = {
            a,
            age: 1,
            t: 1.25,
            face: 1,
            speed: i === 1 ? 0.18 : 0,
            left: 2,
            s: { coat, anger: 0 },
            nap: "tuck",
          };
          rig.draw(ctx, pose, 152 + 285 * i, 202 + 216 * coat, 1.88, 1);
        });
      }
      return c.toDataURL().split(",")[1];
    });
    fs.writeFileSync("/tmp/proportions.png", Buffer.from(image, "base64"));
  } finally {
    await browser.close();
  }
})();
