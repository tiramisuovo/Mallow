// Props are drawn in two layers so rims, fabric and tunnel mouths can occlude paws.
function prop(
  g,
  k,
  x,
  y,
  z,
  t,
  layer = false,
  alpha = 1,
  angle = 0,
  load = 0,
  sky = { kind: "neutral", night: false },
) {
  const { sin, cos, PI } = Math;
  g.save();
  g.translate(x, y);
  g.scale(z, z);
  g.rotate(angle);
  g.globalAlpha *= alpha;
  g.lineCap = g.lineJoin = "round";
  const cocoa = "#976142",
    cream = "#fff3d8",
    rose = "#e39a8d",
    pine = "#507c72",
    sage = "#96b6a0",
    blue = "#799bb1",
    wood = "#e5ad74",
    brown = "#b37750";
  function paint(f, b, w = 1) {
    if (f) {
      g.fillStyle = f;
      g.fill();
    }
    if (b) {
      g.strokeStyle = b;
      g.lineWidth = w;
      g.stroke();
    }
  }
  function box(u, v, w, h, r, f, b) {
    g.beginPath();
    g.roundRect(u, v, w, h, r);
    paint(f, b);
  }
  function dot(u, v, w, h, f, b, r = 0) {
    g.beginPath();
    g.ellipse(u, v, w, h, r, 0, 7);
    paint(f, b);
  }
  function p(d, f, b, w = 1) {
    const a = new Path2D(d);
    if (f) {
      g.fillStyle = f;
      g.fill(a);
    }
    if (b) {
      g.strokeStyle = b;
      g.lineWidth = w;
      g.stroke(a);
    }
  }
  function flower(u, v, r) {
    for (let i = 0; i < 5; i++)
      dot(
        u + r * cos(i * 1.257),
        v + r * sin(i * 1.257),
        r * 0.7,
        r * 0.7,
        cream,
      );
    dot(u, v, r * 0.57, r * 0.57, "#f0b24e");
  }
  if (!layer && furnishings[k] && k !== "shelf") dot(0, 0, 58, 4, "#673c3220");
  if (layer && !["box", "bag", "bed", "tunnel"].includes(k)) {
    g.restore();
    return;
  }
  switch (k) {
    case "box":
    case "bag": {
      const bag = k === "bag",
        w = bag ? 49 : 56,
        h = bag ? 49 : 42;
      if (!layer) {
        if (bag) p("M-20 -53 C-26 -89 26 -89 20 -53", null, cocoa, 3);
        else p("M-56 -41 l-11 -23 h110 l13 23Z", "#efc18a", brown);
        box(-w, -h - 11, w * 2, h, 4, "#905537", cocoa);
      } else {
        box(-w, -h, w * 2, h, 2, bag ? "#e9bd89" : wood, cocoa);
        if (bag) {
          p(
            "M-48 -48L-34 -32V-8L-48 -1 M48 -48L34 -32V-8L48 -1",
            "#cd9161",
            brown,
          );
          flower(0, -24, 6);
        } else {
          box(-10, -h, 20, h, 0, "#f6d5a1");
          p("M-56 -42h112l-9 13H-64Z", "#f8cf93", brown);
          p(
            "M25 -10h16m-13 -4v-9m-3 4l3 -4 3 4m7 5v-9m-3 4l3 -4 3 4",
            null,
            cocoa,
            1.4,
          );
        }
      }
      break;
    }
    case "bed":
      if (!layer) {
        box(-65, -38, 130, 38, 18, "#b56f68", cocoa);
        dot(0, -17, 58, 14, cream);
      } else {
        p("M-65 -24 Q0 -8 65 -24 Q68 1 50 1 H-50 Q-68 0 -65 -24Z", rose, cocoa);
        for (let j = -2; j <= 2; j++) flower(j * 22, -8, 2);
      }
      break;
    case "shelf": {
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        box(37, -61, 7, 34, 2, "#946143", cocoa);
        p("M14 -59 L42 -31 V-40 L23 -59Z", "#be8350", cocoa);
        dot(40, -31, 1.4, 1.4, "#f5c87c");
        g.restore();
      }
      box(-71, -71, 142, 13, 4, "#bd794a", "#885036");
      p("M-71 -68L-63 -77H63L71 -68Z", "#f4ce98", "#a6633d");
      box(-70, -68, 140, 3, 1, "#ffdda8");
      p(
        "M-66 -62 q18 -3 40 0 t40 0 M30 -63 q16 3 34 0",
        null,
        "#87433188",
        0.85,
      );
      dot(-36, -62, 5, 1.2, null, "#985b39");
      break;
    }
    case "cushion": {
      // A soft linen gusset and a depressed top panel share a piped seam.
      const fabric = g.createLinearGradient(0, -37, 0, 1);
      ["#fff1d8", "#f5c2a6", "#e4a08b", "#ba726b", "#904e50"].forEach(
        (color, i) => fabric.addColorStop(i / 4, color),
      );
      const seam =
        "M-66 -14 C-43 -8 -32 " +
        (-16 + load * 4) +
        " 0 " +
        (-14 + load * 3) +
        " S45 -9 66 -14";
      const outline =
        "M-66 -14 Q-61 -22 -65 -31 Q-60 -32 -54 -28 C-28 -41 30 -39 54 -28 Q62 -33 65 -30 Q61 -21 66 -14 L69 -3 Q64 -1 56 -5 C37 2 -38 2 -56 -5 Q-64 -1 -69 -3Z";
      p(outline, fabric, "#99575a", 1.1);
      g.save();
      g.clip(new Path2D(outline));
      const hollow = g.createRadialGradient(0, -22, 3, 0, -22, 53);
      hollow.addColorStop(0, "rgba(117,51,50," + (0.14 + 0.27 * load) + ")");
      hollow.addColorStop(1, "#a8555000");
      dot(0, -22, 55, 10 + load * 2, hollow);
      for (let i = -64; i <= 64; i += 3)
        p("M" + i + " -36q-3 17 0 36", null, "#fff5dc26", 0.55);
      for (let j = 0; j < 10; j++)
        p("M-66 " + (-33 + j * 3) + "q68 6 132 0", null, "#944f441f", 0.45);
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        p(
          "M65 -30 Q55 -22 42 -23 Q55 -20 59 -23 L48 -16 Q61 -21 65 -30 M68 -4L48 -10 Q55 -5 68 -4",
          "#974f504f",
        );
        p("M58 -26 Q52 -24 41 -25 M57 -17 L50 -15", null, "#ffead0ba", 1.1);
        g.restore();
      }
      p(seam, null, "#934e50", 2.6);
      g.translate(0, -0.7);
      p(seam, null, "#ffe0c0", 1.35);
      g.translate(0, 3);
      g.setLineDash([1.5, 2.3]);
      p(seam, null, "#fdc9ae", 0.6);
      g.restore();
      break;
    }
    case "blanket": {
      box(-61, -18, 122, 18, 5, pine, cocoa);
      p("M-61 -14 Q-57 -32 0 -28 Q58 -31 61 -14 Q3 -6 -61 -14Z", sage, pine);
      for (let j = -3; j <= 3; j++) {
        box(j * 16, -26, 3, 23, 1, "#fff3d879");
        p("M" + j * 16 + " -3l1 6", null, cream, 2);
      }
      break;
    }
    case "post":
    case "platform": {
      let tall = k === "platform";
      box(-43, -10, 86, 10, 5, brown, cocoa);
      box(-44, -14, 88, 8, 4, wood, cocoa);
      box(-13, -95, 26, 84, 5, "#c98d60", cocoa);
      for (let i = 0; i < 19; i++)
        box(-12, -91 + 4 * i, 23, 3.3, 1.6, "#f7d9a1");
      if (tall) {
        box(-48, -54, 41, 8, 4, wood, cocoa);
        box(-60, -104, 120, 13, 6, brown, cocoa);
        box(-61, -111, 122, 13, 6, sage, pine);
      } else box(-25, -99, 50, 12, 5, rose, cocoa);
      p("M18 -91l" + 4 * sin(t * 2) + " 24", null, cocoa);
      dot(18 + 4 * sin(t * 2), -65, 6, 6, "#ecac61", brown);
      break;
    }
    case "plant":
      for (let j = -3; j <= 3; j++) {
        g.save();
        g.translate(0, -25);
        g.rotate(j * 0.33 + 0.04 * sin(t * 2 + j));
        p("M0 1 Q-18 -21 0 -55 Q17 -26 0 1", j % 2 ? sage : pine, pine);
        p("M0 1V-40", null, "#d3dfb0");
        g.restore();
      }
      p("M-23 -30H23L17 0H-17Z", "#dc8c66", brown);
      box(-26, -34, 52, 8, 3, "#f3b489", cocoa);
      flower(0, -15, 4);
      break;
    case "tunnel":
      if (!layer) {
        box(-63, -63, 126, 63, 25, blue, pine);
        dot(3, -31, 55, 31, "#394a5a");
      } else {
        p("M-63 -30 Q0 -3 63 -30 Q61 0 45 0H-45 Q-61 0 -63 -30Z", blue, pine);
        p("M-61 -27 Q0 1 61 -27", null, cream, 3);
      }
      break;
    case "window": {
      const kind = sky.kind,
        night = sky.night,
        wet = kind === "rain" || kind === "storm",
        snow = kind === "snow",
        fog = kind === "fog";
      box(-66, -109, 132, 103, 10, "#aa7151", "#815439");
      box(-64, -107, 128, 98, 9, "#ffe6bd");
      g.save();
      box(-59, -102, 118, 88, 6, "#dce9e3");
      g.clip();
      const horizon = g.createLinearGradient(0, -102, 0, -14);
      horizon.addColorStop(
        0,
        night
          ? "#202641"
          : wet
            ? "#60778f"
            : snow
              ? "#a7c4d6"
              : kind === "clear"
                ? "#72bdde"
                : "#a4bfce",
      );
      horizon.addColorStop(1, night ? "#786e93" : wet ? "#b3c8ce" : "#fff3d5");
      box(-60, -103, 120, 92, 0, horizon);
      if (kind === "clear" || kind === "partly") {
        if (night) {
          for (let i = 0; i < 18; i++)
            dot(-54 + ((i * 37) % 104), -99 + ((i * 23) % 58), 0.8, 0.8, cream);
          p("M-31 -94 A12 12 0 1 0 -18 -78 Q-35 -76 -31 -94", "#ffecc5");
        } else {
          g.shadowColor = "#ffdd84";
          g.shadowBlur = 12;
          dot(-32, -79, 12, 12, "#fff3b2");
          g.shadowBlur = 0;
        }
      }
      if (kind !== "clear" && kind !== "neutral") {
        for (let i = 0; i < 5; i++) {
          const u = ((i * 56 + t * 2) % 192) - 96,
            v = -92 + ((i * 17) % 29);
          const color = night ? "#616381" : wet ? "#8fa2b4" : "#fff9ea";
          dot(u, v, 20, 6, color);
          dot(u - 3, v - 5, 9, 8, color);
          dot(u + 7, v - 3, 7, 6, color);
        }
      }
      p(
        "M-60 -42 Q-33 -69 9 -38 Q31 -55 60 -48 V0 H-60Z",
        night ? "#464564" : "#94b5ae",
      );
      p(
        "M-60 -34 Q-26 -47 8 -30 Q38 -52 60 -28 V0 H-60Z",
        night ? "#2b344e" : snow ? "#f1f6fa" : "#5b877b",
      );
      if (fog) box(-60, -102, 120, 94, 0, "#e7edf2ad");
      if (kind === "storm" && t % 8 < 0.16)
        p("M23 -86 L13 -65 H20 L12 -45 L32 -72 H23 L31 -86Z", "#fff5c0");
      if (wet || snow)
        for (let i = 0; i < 38; i++) {
          const v =
            ((i * 37 + t * (snow ? 12 + (i % 12) : 88 + (i % 32))) % 102) - 108;
          const u = ((i * 43) % 131) - 63 + (snow ? sin(t + i) * 5 : -v * 0.13);
          if (wet) p("M" + u + " " + v + "l-2 8", null, "#dcf4ffbe", 1.2);
          else dot(u, v, 1 + (i % 3) * 0.3, 1 + (i % 3) * 0.3, "#ffffffef");
        }
      g.restore();
      box(-2, -104, 4, 93, 1, "#ffebc9");
      box(-60, -65, 120, 4, 1, "#ffebc9");
      box(-74, -14, 148, 12, 4, "#bc7951", cocoa);
      box(-74, -16, 148, 6, 3, "#ffe1ae", brown);
      break;
    }
    case "dish":
      dot(0, -1, 18, 2, "#633d3333");
      p("M-17 -10 Q-15 -1 -10 0 H10 Q15 -1 17 -10Z", sage, pine);
      dot(0, -10, 17, 4, cream, pine);
      dot(0, -10, 14, 2.6, "#a47b56");
      for (let j = 0; j < Math.ceil(7 * load); j++)
        dot(
          ((j * 7) % 20) - 10,
          -11 - (j % 3) * 1.6,
          2.8,
          2.3,
          j % 2 ? "#df995b" : "#b46742",
          cocoa,
        );
      p("M0 -2 Q-8 -8 0 -6 Q8 -8 0 -2", cream);
      break;
    case "butterfly":
      for (let i of [-1, 1]) {
        g.save();
        g.scale(i * (0.63 + 0.34 * sin(t * 17)), 1);
        dot(8, -5, 7, 11, "#f4b59f", "#995752", 0.55);
        dot(6, 6, 6, 6, "#ffdc8a", "#995752");
        dot(11, -9, 2, 3, cream);
        g.restore();
      }
      dot(0, 0, 1.7, 7, "#6a4748");
      p("M-4 -10L0 -4 4 -10", null, cocoa);
      break;
    case "ladybug":
      for (let i of [-1, 1])
        for (let j = -1; j < 2; j++) {
          p(
            "M" + 4 * j + " 0l" + sin(12 * t + j) * 2 + " " + 7 * i,
            null,
            inkColor(),
            1.4,
          );
          dot(3 * j, 3 * i, 1, 1, "black");
        }
      dot(6, 0, 4, 4, "#463635");
      dot(-1, 0, 7, 6, "#e86447", "#66362c");
      for (let j of [-3, 2])
        for (let i of [-2, 2]) dot(j, i, 1.35, 1.35, "#442c2e");
      p("M-8 0H5", null, "#462e2e");
      break;
    case "feather":
      p(
        "M-3 13 Q-15 -3 7 -19 Q12 -9 5 -4L9 -5Q7 5 -3 13",
        "#f9edd8",
        "#aa8876",
      );
      p("M-7 18L6 -14", null, "#a68c74");
      break;
    case "yarn":
      dot(0, 0, 14, 14, sage, pine);
      for (let j = -1; j <= 1; j++) dot(0, 0, 5, 13, null, cream, j * 0.75);
      p("M0 13q15 -5 23 2", null, pine, 1.7);
      break;
    case "mouse":
      p("M-10 0 q-10 " + 12 * sin(t * 5) + " -19 0", null, rose, 1.8);
      dot(0, 0, 13, 8, "#b0a2a5", cocoa);
      dot(4, -7, 4, 5, rose, cocoa);
      dot(9, -2, 1.7, 2, "#392f31");
      dot(13, 1, 2, 1.6, rose);
      break;
    case "bubble":
      dot(0, 0, 14, 14, "#9de6ff40", "#aff0ed");
      dot(-5, -6, 3, 2, "white");
      p("M-8 9Q0 15 9 8", null, "#ffdbef", 2);
      break;
    case "leaf":
      p("M-15 6 Q-6 -12 15 -7 Q6 11 -15 6", "#e69247", "#bf6946");
      p("M-18 8L11 -5", null, cocoa);
      break;
    case "bird":
      dot(0, 0, 13, 10, "#e3b784", cocoa);
      dot(8, -7, 8, 8, "#db9262", cocoa);
      dot(10, -8, 1.8, 2, inkColor());
      p("M15 -8l7 3 -7 2Z", "#f6c266", brown);
      dot(-6, -3, 12, 6, blue, pine, 0.6 + sin(14 * t) * 0.67);
      break;
    case "cup":
      dot(10, 0, 5, 6, null, brown);
      box(-10, -11, 20, 22, 4, cream, cocoa);
      flower(0, 0, 3);
      dot(0, -10, 10, 3, brown, cocoa);
      break;
    case "season": {
      const month = new Date().getMonth();
      if (month < 2 || month === 11) {
        for (let i = 0; i < 6; i++) {
          g.rotate(PI / 3);
          p("M0 0V-14M-4 -10L0 -6 4 -10", null, "#ace3f2", 1.9);
        }
      } else if (month < 5) flower(0, 0, 7);
      else if (month < 8) {
        dot(0, 0, 9, 9, "#f6bc47", brown);
        for (let i = 0; i < 10; i++) {
          g.rotate(PI / 5);
          dot(0, -12, 3, 5, "#ffdb6e");
        }
      } else {
        dot(0, 1, 8, 11, wood, brown);
        box(-10, -9, 20, 7, 3, brown);
        p("M0 -9l3 -5", null, cocoa, 2);
      }
      break;
    }
    case "firefly":
      g.shadowColor = "#ffe56b";
      g.shadowBlur = 16;
      dot(0, 0, 4 + sin(5 * t), 4 + sin(5 * t), "#fff889");
      dot(-4, -4, 4, 2, "#daf2ee");
      break;
  }
  function inkColor() {
    return "#413537";
  }
  g.restore();
}
