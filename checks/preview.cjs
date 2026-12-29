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
    await page.goto("http://127.0.0.1:8061/");
    const frames = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 600;
      c.height = 320;
      const ctx = c.getContext("2d"),
        rig = new Cat(),
        all = [];
      const pose = {
        a: "sit",
        age: 0,
        left: 3,
        face: 1,
        speed: 0,
        s: { coat: 0, anger: 0 },
        nap: "curl",
      };
      for (let i = 0; i < 288; i++) {
        const t = i / 24;
        pose.t = t;
        ctx.clearRect(0, 0, 600, 320);
        ctx.save();
        ctx.scale(2, 2);
        const walking = clamp((t - 2.3) / 2.5),
          off = clamp((t - 11) * 1.7);
        const x = 72 + 144 * walking,
          y =
            137 -
            19 * clamp((walking - 0.58) * 2.5) -
            8 * Math.sin(Math.PI * clamp((walking - 0.56) * 2.3));
        const a =
          t < 1.1
            ? "sit"
            : t < 2.3
              ? "watch"
              : t < 4.8
                ? "walk"
                : t < 6.7
                  ? "knead"
                  : t < 7.6
                    ? "blink"
                    : t < 10.4
                      ? "sleep"
                      : t < 11
                        ? "stretch"
                        : "sit";
        pose.age = a === pose.a ? pose.age + 1 / 24 : 0;
        pose.a = a;
        pose.speed = a === "walk" ? 0.17 : 0;
        const fade = clamp(t * 3) * (1 - off);
        prop(
          ctx,
          "cushion",
          216,
          137,
          1,
          t,
          false,
          fade,
          0,
          clamp((walking - 0.58) * 2.5),
        );
        ctx.globalAlpha = fade;
        rig.draw(ctx, pose, x, y, 1, i === 0 ? 1 : 1 / 24);
        ctx.globalAlpha = 1;
        if (t < 6)
          prop(
            ctx,
            "butterfly",
            35 + 43 * t,
            24 + Math.sin(t * 2) * 12,
            1,
            t,
            false,
            clamp((t - 0.55) * 2) * clamp(6 - t),
            0.3 * Math.sin(4 * t),
          );
        ctx.restore();
        all.push(c.toDataURL().split(",")[1]);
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
