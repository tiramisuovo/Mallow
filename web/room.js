function cycle(hour) {
  const sun = clamp((hour - 6) / 12);
  return {
    hour,
    sun,
    light: clamp(0.5 + 5 * Math.sin((Math.PI * (hour - 6)) / 12)),
    objects: [0.08, 0.47, 0.9],
  };
}
function room(c, w, h, e) {
  const { sun, light } = e;
  const rect = (x, y, a, b, color, r = 0) => {
    c.beginPath();
    c.roundRect(x, y, a, b, r);
    c.fillStyle = color;
    c.fill();
  };
  const dot = (x, y, a, b, color) => {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, 7);
    c.fillStyle = color;
    c.fill();
  };
  function shape(d, col) {
    c.fillStyle = col;
    c.fill(new Path2D(d));
  }
  const grad = (y, b, a, d) => {
    let g = c.createLinearGradient(0, y, 0, b);
    g.addColorStop(0, a);
    g.addColorStop(1, d);
    return g;
  };
  c.fillStyle = grad(0, h, "#e2b398", "#ffebc8");
  c.fillRect(0, 0, w, h);
  c.save();
  let scale = Math.min(w / 400, h / 535);
  c.translate(w / 2, h * 0.72);
  c.scale(scale, scale);
  c.translate(-200, 0);
  rect(-2000, -39, 4400, 39, "#c3835f");
  rect(-2000, -35, 4400, 30, "#edb284");
  rect(-2000, 0, 4400, 1500, grad(0, 240, "#ce8865", "#ffcf9c"));
  for (let j = 0; j < 12; j++) {
    let y = 3 + j * j * 7;
    rect(-2000, y, 4400, 1.5, "#ad674855");
    for (let i = -8; i < 9; i++)
      rect((i + (j % 2) * 0.5) * 180, y, 1, 7 * (2 * j + 1), "#ad674866");
  }
  rect(49, -327, 296, 223, "#a7584140", 24);
  rect(54, -340, 292, 223, "#b57a59", 22);
  rect(57, -344, 286, 218, "#fff5d9", 21);
  rect(69, -332, 262, 193, grad(-332, -152, "#8dc9d4", "#ffebc9"), 11);
  c.save();
  c.globalAlpha = 1 - light;
  rect(69, -332, 262, 193, grad(-332, -152, "#222846", "#88759b"), 11);
  for (let i = 1; i <= 25; i++)
    dot(78 + ((i * 79) % 245), -317 + ((i * 53) % 125), 1, 1, "white");
  c.restore();
  dot(103 + 190 * sun, -269 - 32 * Math.sin(sun * 3.14), 21, 21, "#fffad9");
  for (let i = 0; i < 8; i++) {
    let x = 69 + i * 33,
      y = -190 + 15 * Math.sin(i * 7);
    rect(x, y, 32, 55, "#94aba0");
    shape("M" + x + " " + y + "l16 -15 16 15Z", "#bd8070");
    rect(x + 7, y + 8, 7, 12, "#ffe2a0");
  }
  for (let i = 0; i < 17; i++)
    dot(85 + i * 14, -150 + Math.sin(i) * 4, 15, 16, "#668d76");
  rect(195, -334, 10, 200, "#fff4da");
  rect(67, -254, 266, 8, "#fff4da");
  rect(42, -142, 316, 17, "#ffedc3", 6);
  rect(46, -128, 308, 7, "#cb8b61", 4);
  for (let i = 0; i < 8; i++) {
    c.save();
    c.translate(88, -168);
    c.rotate(i * 0.55 - 2);
    dot(0, -22, 7, 23, i % 2 ? "#477960" : "#72a172");
    c.restore();
  }
  shape("M68 -174h41l-6 31H74Z", "#bd6044");
  rect(64, -177, 48, 8, "#df8561", 3);
  dot(201, 73, 186, 51, "#bf764e60");
  dot(200, 68, 185, 51, "#f7deaf");
  dot(200, 68, 172, 46, "#ca826b");
  dot(200, 68, 168, 44, "#edac89");
  for (let i = -1; i <= 1; i++)
    shape("M" + (200 + i * 60) + " 81l15 8 -15 8 -15 -8Z", "#f6cfa3");
  // Sisal post and hanging pompom
  rect(14, 6, 86, 15, "#ae6e4c", 7);
  rect(38, -106, 32, 119, "#ad704e", 7);
  for (let i = 0; i < 21; i++) rect(39, -98 + i * 5, 30, 4, "#edc68b", 2);
  rect(22, -112, 84, 16, "#a66047", 8);
  rect(87, -96, 2, 33, "#774639");
  dot(88, -55, 10, 10, "#be6260");
  rect(275, -50, 110, 72, "#b8774a", 5);
  rect(282, -46, 98, 25, "#724538", 4);
  shape("M275 -28h110v51H275Z", "#dda061");
  shape("M275 -28l-16 16h106l20 -16Z", "#fac386");
  rect(319, -12, 20, 35, "#edb879");
  dot(184, 25, 79, 22, "#a55a50");
  dot(184, 19, 78, 21, "#db7363");
  dot(184, 14, 69, 15, "#ec9080");
  c.save();
  c.globalAlpha = light * 0.2;
  shape(
    "M69 -139H331L" + (510 - 350 * sun) + " 105H" + (205 - 350 * sun) + "Z",
    "#ffffca",
  );
  c.restore();
  c.restore();
  c.fillStyle = "rgba(24,27,67," + 0.55 * (1 - light) + ")";
  c.fillRect(0, 0, w, h);
}
