// Render a short deterministic pose demonstration with the shipping rig.
const { chromium } = require("playwright");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const dir = fs.mkdtempSync(os.tmpdir() + "/mallow-");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const page = await b.newPage();
    await page.setViewportSize({ width: 560, height: 354 });
    await page.goto("http://127.0.0.1:8061/");
    const frames = await page.evaluate(() => {
      const all = [];
      settings.space = "large";
      settings.size = 140;
      settings.fps = 60;
      m.s.x = 0.21;
      $("#piece").value = "shelf";
      placeAt(433, 234);
      world.next = 100;
      world.visit(m, { span: W / z - 156 });
      for (let i = 0; i < 432; i++) {
        if (i === 105) pendingTreat = true;
        if (i === 211) {
          $("#fly").click();
          Object.assign(world.event, {
            duration: 9.2,
            seed: 1.75,
            returns: true,
            reverse: true,
          });
        }
        frame(last + 1000 / 24);
        all.push(canvas.toDataURL().split(",")[1]);
      }
      return all;
    });
    frames.forEach((s, i) =>
      fs.writeFileSync(dir + "/" + i + ".png", Buffer.from(s, "base64")),
    );
    const r = spawnSync(
      "ffmpeg",
      [
        "-loglevel",
        "error",
        "-framerate",
        "24",
        "-i",
        dir + "/%d.png",
        "-c:v",
        "libwebp_anim",
        "-quality",
        "90",
        "-loop",
        "0",
        "-y",
        "/tmp/Mallow-demo.webp",
      ],
      { stdio: "inherit" },
    );
    if (r.status !== 0) throw Error("webp encoding failed");
  } finally {
    await b.close();
  }
})();
