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
            watch: 3,
            scratch: 4,
            knead: 4,
            peek: 2,
            hide: 2,
            side: 2,
            curl: 2,
            loaf: 2,
            run: 6,
          })) {
            const rig = new Cat();
            rig.next = rig.ear = 1000;
            for (let j = 0; j < n; j++) {
              g.clearRect(0, 0, 192, 144);
              let speed = a === "walk" ? 0.18 : a === "run" ? 0.54 : 0;
              const pose = {
                s: { coat, anger: 0 },
                a: ["curl", "loaf", "side"].includes(a) ? "sleep" : a,
                nap: a,
                face,
                speed,
                t:
                  j * (["scratch", "knead", "groom"].includes(a) ? 0.22 : 0.66),
                age: 1,
                left: 1,
              };
              rig.phase = (j * Math.PI * 2) / n - (5 + 17 * speed);
              rig.draw(g, pose, 96, 125, 1.13, 1);
              out["cat" + coat + (face === 1 ? "r" : "l") + "_" + a + j] = icon
                .toDataURL()
                .split(",")[1];
            }
          }
        }
      }
      for (const k of [
        ...Object.keys(furnishings),
        ...Object.keys(encounters),
      ]) {
        for (let j = 0; j < (furnishings[k] ? 2 : 4); j++) {
          if (
            j === 1 &&
            furnishings[k] &&
            !["bed", "box", "bag", "tunnel"].includes(k)
          )
            continue;
          g.clearRect(0, 0, 192, 144);
          if (furnishings[k]) prop(g, k, 96, 129, 1.13, 2, !!j);
          else prop(g, k, 96, 72, 2.15, j * 0.105, false, 1, j * 0.36);
          out["prop_" + k + j] = icon.toDataURL().split(",")[1];
        }
      }
      for (const kind of [
        "clear",
        "partly",
        "cloud",
        "fog",
        "rain",
        "snow",
        "storm",
      ])
        for (const night of [true, false]) {
          g.clearRect(0, 0, 192, 144);
          prop(g, "window", 96, 129, 1.13, 2, false, 1, 0, 0, { kind, night });
          out["sky_" + kind + (night ? "_night" : "_day")] = icon
            .toDataURL()
            .split(",")[1];
        }
      icon.width = icon.height = 256;
      g.fillStyle = "#fff2d6";
      g.beginPath();
      g.arc(128, 128, 126, 0, 7);
      g.fill();
      new Cat().draw(
        g,
        { a: "sit", s: { coat: 0, anger: 0 }, t: 0, speed: 0, age: 0, face: 1 },
        133,
        222,
        1.96,
        1,
      );
      out.icon = icon.toDataURL().split(",")[1];
      return out;
    });
    const dir = "android/src/main/res/drawable-nodpi/";
    fs.mkdirSync(dir, { recursive: true });
    for (const dest of [
      "web/icon.png",
      "android/src/main/res/drawable/icon.png",
    ])
      fs.writeFileSync(dest, Buffer.from(frames.icon, "base64"));
    delete frames.icon;
    for (const [k, data] of Object.entries(frames))
      fs.writeFileSync(dir + k + ".png", Buffer.from(data, "base64"));
    console.log(Object.keys(frames).length + " launcher frames");
  } finally {
    await browser.close();
  }
})();
