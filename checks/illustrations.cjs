const { chromium } = require("playwright");
const fs = require("node:fs");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const p = await b.newPage();
    p.on("pageerror", console.error);
    await p.goto("http://127.0.0.1:8061/");
    const out = await p.evaluate(() => {
      const C = document.createElement("canvas");
      C.width = 1100;
      C.height = 1120;
      const g = C.getContext("2d");
      const states = [
        "peek",
        "peek",
        "sleep",
        "knead",
        "sleep",
        "scratch",
        "sit",
        "peek",
        "sniff",
        "walk",
        "watch",
        "play",
        "sleep",
        "sleep",
        "sleep",
        "held",
        "tail",
        "groom",
        "stretch",
        "pounce",
      ];
      states.forEach((a, i) => {
        const k = Object.keys(furnishings)[i];
        const u = 110 + (i % 5) * 220,
          v = 258 + Math.floor(i / 5) * 278;
        const pose = {
          a,
          t: 1.5,
          age: 0.42,
          left: 1,
          speed: a === "walk" ? 0.19 : 0,
          face: 1,
          nap:
            i === 12 ? "curl" : i === 13 ? "side" : i === 14 ? "loaf" : "tuck",
          s: { coat: 0, anger: 0 },
        };
        if (k) prop(g, k, u, v, 1.28, 1.5);
        const offset =
          { bed: 15, blanket: 18, cushion: 19, platform: 109, shelf: 73 }[k] ||
          0;
        new Cat().draw(
          g,
          pose,
          u - (["post", "plant"].includes(k) ? 46 : 0),
          v - 1.28 * offset,
          1.28,
          1,
        );
        if (k) prop(g, k, u, v, 1.28, 1.5, true);
        if (i > 9)
          prop(g, Object.keys(encounters)[i - 9], u + 55, v - 149, 1.1, 1.5);
      });
      return C.toDataURL().split(",")[1];
    });
    fs.writeFileSync("/tmp/kitten.png", Buffer.from(out, "base64"));
  } finally {
    await b.close();
  }
})();
