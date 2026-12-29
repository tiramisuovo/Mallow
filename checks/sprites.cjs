// Render launcher assets with the same rig and palette as both interactive hosts.
const { chromium } = require("playwright");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const p = await browser.newPage();
    await p.goto("http://127.0.0.1:8061/");
    const frames = await p.evaluate(() => {
      const out = {};
      const icon = document.createElement("canvas");
      icon.width = 192;
      icon.height = 144;
      const g = icon.getContext("2d");
      for (let coat = 0; coat < 3; coat++) {
        for (const face of [-1, 1]) {
          for (const [a, n] of Object.entries({
            walk: 8,
            sit: 3,
            groom: 4,
            sleep: 3,
            stretch: 2,
            blink: 1,
          })) {
            const rig = new Cat();
            rig.next = rig.ear = 1000;
            for (let j = 0; j < n; j++) {
              g.clearRect(0, 0, 192, 144);
              let speed = a === "walk" ? 0.18 : 0;
              const pose = {
                s: { coat, anger: 0 },
                a,
                face,
                speed,
                t: j * (a === "groom" ? 0.23 : 0.66),
                age: 1,
                left: 1,
              };
              rig.phase = (j * Math.PI * 2) / n - (5 + 17 * speed);
              rig.draw(g, pose, 96, 135, 1.17, 1);
              out["cat" + coat + (face === 1 ? "r" : "l") + "_" + a + j] = icon
                .toDataURL()
                .split(",")[1];
            }
          }
        }
      }
      return out;
    });
    const dir = "android/src/main/res/drawable-nodpi/";
    fs.mkdirSync(dir, { recursive: true });
    for (const [k, data] of Object.entries(frames))
      fs.writeFileSync(dir + k + ".png", Buffer.from(data, "base64"));
    console.log(Object.keys(frames).length + " launcher frames");
  } finally {
    await browser.close();
  }
})();
