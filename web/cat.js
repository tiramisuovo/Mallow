// All poses use the same landmarks. Local y=0 is the contact plane.
class Cat {
  constructor() {
    this.pose = {};
    this.phase = 0;
    this.next = 2;
    this.ear = 1;
  }
  draw(g, m, x, y, z, dt) {
    const { sin, cos, PI } = Math,
      t = m.t,
      a = m.a,
      pose = this.pose;
    const mix = (key, v, rate = 7) =>
      (pose[key] =
        (pose[key] || 0) +
        (+v - (pose[key] || 0)) * (1 - Math.exp(-dt * rate)));
    const act = (k) => mix(k, a === k);
    const sleep = mix("sleep", a === "sleep" || a === "hide"),
      sit = mix(
        "sit",
        [
          "sit",
          "groom",
          "watch",
          "yawn",
          "blink",
          "swat",
          "peek",
          "scratch",
        ].includes(a),
      ),
      stretch = act("stretch"),
      held = act("held"),
      sniff = act("sniff"),
      eat = act("eat"),
      groom = act("groom"),
      happy = act("blink"),
      angry = mix("wary", m.s.anger > 0.66 || a === "startle"),
      yawn = act("yawn"),
      scratch = act("scratch"),
      knead = act("knead"),
      tilt = act("watch"),
      swat = mix(
        "swat",
        a === "swat" || (!!m.tracking?.pursue && m.air > 0.65),
      ),
      pounce = act("pounce"),
      stalk = act("stalk"),
      chase = act("tail"),
      peek = act("peek");
    const curl = mix("curl", a === "sleep" && m.nap === "curl"),
      side = mix("side", a === "sleep" && m.nap === "side"),
      loaf = mix("loaf", a === "sleep" && m.nap === "loaf"),
      back = a === "sleep" ? 0 : mix("back", a === "roll");
    // A nap can interrupt a roll. Never carry the roll angle into sleep.
    if (a === "sleep") pose.back = 0;
    const velocity = Math.abs(m.stride ?? m.speed),
      move = mix("move", clamp(velocity * 7) + chase * 0.65),
      run = mix("run", clamp(velocity * 2 - 0.55));
    this.phase += dt * (5 + velocity * 18 + chase * 6);
    const q = this.phase,
      breath = sin(t * 2.2 + 0.36 * sin(t * 0.86)),
      bob = move * (1.2 + run * 2) * cos(q * 2);
    if (t > this.next) {
      this.closed = t;
      this.next = t + 2 + Math.random() * 7;
    }
    if (t > this.ear) {
      this.flick = t;
      this.ear = t + 1.2 + Math.random() * 9;
    }
    const [light, fur, shade, stripe, line] = [
        ["#ffd49c", "#f5ab64", "#d98248", "#cd7036", "#955338"],
        ["#c4ccda", "#939bae", "#68778d", "#535f76", "#494357"],
        ["#93766d", "#674f50", "#443540", "#3c2d38", "#392637"],
      ][m.s.coat],
      milk = "#fff5df",
      white = "#fffaf0",
      toe = "#edd2b9",
      ink = "#482f2c";
    function fill(p, f, b, w = 0.85) {
      if (f) {
        g.fillStyle = f;
        g.fill(p);
      }
      if (b) {
        g.lineWidth = w;
        g.strokeStyle = b;
        g.stroke(p);
      }
    }
    function path(d, ...style) {
      fill(new Path2D(d), ...style);
    }
    function oval(u, v, w, h, f, r = 0, b = null) {
      let p = new Path2D();
      p.ellipse(u, v, w, h, r, 0, 7);
      fill(p, f, b);
    }
    function grad(top, bot, ...colors) {
      let h = g.createLinearGradient(0, top, 0, bot);
      colors.forEach((c, i) => h.addColorStop(i / (colors.length - 1), c));
      return h;
    }
    g.save();
    g.translate(x, y);
    g.scale(z * m.face, z);
    g.lineCap = g.lineJoin = "round";
    oval(
      0,
      0,
      43,
      2.7,
      "rgba(65,36,24," + 0.105 * (1 - held) * (1 - (m.air || 0)) + ")",
    );
    const compression = m.compress || 0;
    g.scale(1 + 0.045 * compression, 1 - 0.15 * compression);
    const arc = sin(PI * clamp(m.age / 0.68)) * pounce;
    g.translate(
      0,
      -23 * held - 20 * back - 21 * arc - (a === "startle" ? 9 * angry : 0),
    );
    g.translate(0, -20);
    g.rotate(
      (m.pitch || 0) +
        2.99 * back +
        0.12 * held * sin(4 * t) +
        0.16 * chase * sin(t * 9),
    );
    g.translate(0, 20);
    const h =
        -33 +
        12 * sit +
        15 * sleep * (1 - back) -
        9 * stretch +
        bob +
        9 * stalk,
      s =
        -33 -
        11 * sit +
        15 * sleep * (1 - back) +
        14 * stretch +
        6 * sniff +
        12 * eat +
        10 * stalk -
        9 * scratch +
        bob,
      rear = -21 + 6 * sit + 10 * curl,
      front = 17 - 4 * sit + 5 * stretch - 9 * curl;
    // Cubic tail, tapered and banded along the curve
    const low = clamp(sleep + sit * 0.82 + run * 0.62),
      tx = -51 + sin(1.83 * t) * 9 + low * 57 + 17 * curl + chase * 58,
      ty = -72 + low * 64 + sin(t * 2.3) * 5 + angry * 14;
    function tail() {
      const point = (u) => {
        const v = 1 - u;
        return [
          v ** 3 * rear +
            3 * v * v * u * (-60 + 8 * low) +
            3 * v * u * u * (-70 + 14 * low + 7 * sin(t * 1.7)) +
            u ** 3 * tx,
          v ** 3 * h +
            3 * v * v * u * (h + 17 - 10 * sleep) +
            3 * v * u * u * (-94 + 91 * low + 5 * sin(1.7 * t)) +
            u ** 3 * ty,
        ];
      };
      for (let pass = 0; pass < 2; pass++) {
        let p = point(0);
        for (let j = 1; j <= 32; j++) {
          const v = point(j / 32);
          g.beginPath();
          g.moveTo(...p);
          g.lineTo(...v);
          g.lineWidth =
            12 + 5.7 * sin((j * PI) / 34) - j * 0.075 + (pass ? 0 : 1.5);
          g.strokeStyle = pass
            ? j > 28
              ? milk
              : [14, 15, 21, 22, 26].includes(j)
                ? stripe
                : fur
            : line;
          g.stroke();
          if (pass && j % 3 === 1 && j < 30) {
            const angle = Math.atan2(v[1] - p[1], v[0] - p[0]);
            g.save();
            g.translate(...v);
            g.rotate(angle);
            const r = g.lineWidth / 2;
            for (const side of [-1, 1]) {
              g.save();
              g.scale(1, side);
              path("M-3 " + (r - 1) + "q4 -1 8 3l-3 -5Z", j > 26 ? milk : fur);
              path("M-3 " + (r - 3) + "l5 2", null, "#fff5db88", 0.8);
              g.restore();
            }
            g.restore();
          }
          p = v;
        }
      }
    }
    tail();
    function leg(isFront, far) {
      const phase = q + (isFront ? 1.6 : 0) + (far ? PI - 2.4 * run : 0);
      let u = isFront ? front : rear,
        v = isFront ? s : h;
      const alternating = (far ? -1 : 1) * sin(t * 7);
      let px =
        u +
        (far ? -4 : 4) +
        move * (14 + run * 7) * sin(phase) +
        (isFront ? 16 : -4) * stretch +
        (isFront ? 3 : 17) * sit +
        (isFront ? 5 : 12) * sleep +
        (isFront ? 21 : -21) * side +
        held * 4 * alternating +
        (isFront ? 1 : -1) * (m.air || 0) * 10;
      let py =
        -4 -
        Math.max(0, cos(phase)) * move * 10 +
        held * 13 -
        4 * held * alternating -
        ((m.air || 0) + arc) * (isFront ? 11 : 7);
      if (isFront) {
        const reach =
          (far
            ? 0
            : groom * (0.9 + 0.08 * sin(7 * t)) +
              swat * (0.72 + 0.18 * sin(t * 16))) +
          scratch * (0.85 + 0.12 * alternating);
        py -= reach * (37 - 6 * groom) + knead * (1 + alternating) * 5;
        px += reach * (19 - 6 * groom) + knead * 5 + 10 * arc;
      }
      px += (isFront ? -10 : 5) * loaf;
      py -= 5 * loaf;
      if (back) {
        py -= back * (10 + alternating * 2);
        px += back * (isFront ? -12 : 5);
      }
      // Taper the limb continuously into the toes, even when a paw lifts.
      const bend = (isFront ? -2 : 4.4) * (1 - sleep),
        mid = (v + py) / 2,
        knee = (u + px) / 2 + bend,
        root = isFront ? 8.1 : 10.4;
      const p = new Path2D();
      p.moveTo(u - root, v);
      p.bezierCurveTo(
        u - root - 1,
        v + (py - v) * 0.34,
        knee - 5.5,
        mid,
        px - 5.2,
        py - 2,
      );
      p.bezierCurveTo(px - 6.3, py + 3.3, px - 3, py + 4.2, px + 1.2, py + 4.2);
      p.bezierCurveTo(
        px + 9.6,
        py + 4.8,
        px + 10.5,
        py - 1.8,
        px + 5.2,
        py - 3.5,
      );
      p.bezierCurveTo(
        knee + 5.9,
        mid,
        u + root + 1,
        v + (py - v) * 0.36,
        u + root,
        v,
      );
      p.closePath();
      return { p, px, py, far };
    }
    const legs = [
      leg(false, true),
      leg(true, true),
      leg(false, false),
      leg(true, false),
    ];
    const b = breath * 0.72,
      hip = h - 16 - b,
      neck = s - 15 - b;
    const body = new Path2D();
    // One continuous back from the rump through the shoulders.
    body.moveTo(rear - 15, h + 1);
    body.bezierCurveTo(rear - 15, hip - 4, rear + 1, hip - 2, front - 7, neck);
    body.bezierCurveTo(
      front + 12,
      neck - 3,
      front + 18,
      s + 8,
      front + 7,
      s + 15,
    );
    body.bezierCurveTo(
      front - 1,
      s + 19,
      -2 + sit * 9,
      (s + h) * 0.5 + 20 + sit * 11 - b,
      rear + 3,
      h + 14,
    );
    body.bezierCurveTo(rear - 9, h + 17, rear - 16, h + 11, rear - 15, h + 1);
    body.closePath();
    const coat = grad(
      Math.min(hip, neck) - 1,
      Math.max(h, s) + 17,
      light,
      fur,
      fur,
      light,
      milk,
    );
    // Underpaint the outline once. The shared coat covers internal edges.
    for (const part of [body, ...legs.map((l) => l.p)])
      fill(part, null, line, 1.7);
    for (const l of legs)
      if (l.far) fill(l.p, grad(l.py - 18, l.py, shade, shade, toe));
    fill(body, coat);
    for (const l of legs) if (!l.far) fill(l.p, coat);
    g.save();
    g.clip(body);
    for (let i = 0; i < 3; i++) {
      let u = rear + 2 + i * 8,
        v = hip + (neck - hip) * i * 0.21;
      path(
        "M" + u + " " + (v - 5) + "q-2 9 4 " + (16 - i * 2) + "q-1 -8 2 -16Z",
        stripe,
      );
    }
    oval(front + 7, s + 5, 12, 17, milk, 0.24);
    for (let i = 0; i < 29; i++) {
      const u = rear - 10 + ((i * 37) % 56),
        v = h - 11 + ((i * 19) % 23);
      path(
        "M" + u + " " + v + "l-2 1.1",
        null,
        i % 2 ? "#fff7df55" : "#6a351322",
        0.65,
      );
    }
    g.restore();
    for (const { p, px, py, far } of legs) {
      if (far) continue;
      g.save();
      g.clip(p);
      // Warm reflected light over the ankle gives the raised paw depth.
      const ankle = g.createRadialGradient(px, py - 4, 0, px, py - 4, 14);
      ankle.addColorStop(0, light + "b0");
      ankle.addColorStop(1, light + "00");
      oval(px, py - 4, 15, 15, ankle);
      const sock = g.createRadialGradient(px + 1, py + 2, 3, px, py, 13);
      sock.addColorStop(0, white);
      sock.addColorStop(0.54, milk);
      sock.addColorStop(1, milk + "00");
      oval(px, py, 14, 14, sock);
      for (const toeX of [px + 2.2, px + 5.5]) {
        path(
          "M" + toeX + " " + (py + 3.9) + "q.85 -1.5 -.25 -2.7",
          null,
          "#bd876d99",
          0.65,
        );
      }
      g.restore();
    }
    if (curl > 0.01) {
      g.save();
      g.globalAlpha *= curl;
      path("M-40 -14 Q-40 1 -5 -7", null, line, 11);
      path("M-40 -14 Q-40 1 -5 -7", null, fur, 9.5);
      oval(-6, -7, 6, 4.6, white);
      g.restore();
    }
    // Soft throat and cheek line
    const hx =
        front + 10 - 5 * sit - 10 * curl + sniff * 6 + eat * 10 - 4 * chase,
      hy =
        s -
        17 +
        13 * sleep * (1 - back) -
        10 * loaf +
        24 * back +
        7 * stretch +
        8 * sniff +
        eat * (11 + 2.2 * sin(t * 7)) +
        groom * (6 + 2 * sin(t * 7)) +
        breath -
        4 * peek;
    g.save();
    g.translate(front + 3, s - 4);
    g.scale(1.04, 0.88 - 0.32 * sleep - 0.27 * stretch);
    g.rotate(0.045 * breath);
    path(
      "M-12 -9 Q-14 0 -17 3 L-12 2 Q-12 7 -14 10 L-9 8 Q-8 14 -3 17 L-3 14 Q2 20 4 20 L5 15 Q10 16 13 8 L10 9 Q15 5 15 -2 L17 0 Q15 -9 10 -12Z",
      grad(-10, 19, milk, milk, white),
      "#b9815922",
      0.7,
    );
    path(
      "M-12 -1 Q-7 4 -8 9 L-5 6 Q-4 12 2 15 L1 10 Q7 13 11 4 Q6 7 7 1Z",
      white,
    );
    g.restore();
    g.translate(hx, hy);
    g.rotate(
      0.035 * sin(t * 1.55) +
        0.28 * sniff +
        0.36 * eat -
        (m.look || 0) * 0.32 +
        0.29 * groom -
        0.2 * happy -
        0.23 * yawn +
        tilt * (0.19 + 0.1 * sin(t * 2.4)) +
        0.25 * curl +
        0.48 * side -
        1.44 * back -
        0.27 * chase,
    );
    for (const i of [-1, 1]) {
      g.save();
      g.translate(i * 13, -10);
      g.rotate(
        i *
          (0.22 +
            0.84 * angry +
            0.24 * sleep +
            (i === 1 ? 0.32 : 0.08) *
              Math.exp(-11 * Math.abs(t - (this.flick ?? -3)))),
      );
      path("M-9 2 Q-8 -16 -4 -22 Q-1 -25 10 0Z", light, line, 1);
      path(
        "M-6 -2 Q-6 -14 -4 -18 Q0 -14 6 -2Z",
        grad(-17, -2, "#e68577", "#ffc8b3"),
      );
      path("M-6 0 l-1 -8 4 4 1 -5 4 7Z", milk);
      g.restore();
    }
    const head = new Path2D(
      "M-23 -3 Q-21 -17 -7 -19 L-9 -22 Q-4 -22 -1 -19 Q2 -23 7 -22 L5 -19 Q20 -18 23 -4 Q24 0 27 1 L24 2 Q25 6 29 7 L24 8 Q24 11 26 13 L20 12 L21 15 Q12 20 3 20 Q-9 21 -20 15 L-19 12 L-26 14 Q-24 10 -24 9 L-29 7 Q-24 5 -24 2 L-27 1Z",
    );
    fill(head, grad(-18, 16, light, fur, light, milk), line, 1);
    g.save();
    g.clip(head);
    for (const i of [-1, 0, 1]) {
      g.save();
      g.translate(i * 6 + 1, -19);
      g.rotate(i * 0.25);
      path("M-2 -2 Q-3 6 0 10 Q1 4 3 -2Z", stripe);
      g.restore();
    }
    path("M-20 11 Q-5 9 2 -5 Q6 6 22 10 L20 23 H-16Z", white);
    for (let i of [-1, 1]) {
      g.save();
      g.scale(i, 1);
      path("M14 6Q22 8 28 5L26 9 29 14 17 19 11 17Z", milk);
      path("M17 7l5 2 M15 10l5 2", null, white, 1);
      path("M24 -4 Q19 0 15 0 Q19 2 25 -1 M25 3 L17 5 24 6Z", stripe);
      g.restore();
    }
    g.restore();
    const shut = Math.max(
      sleep,
      happy * (0.85 + 0.15 * cos(t * 3)),
      clamp(1 - Math.abs(t - (this.closed ?? -4) - 0.11) * 9),
    );
    const gaze = 2.6 - 2 * tilt - 2 * peek + 1.3 * sin(t * 1.7) * tilt;
    for (const i of [-1, 1]) {
      g.save();
      g.translate(gaze + i * 10.2, 1.2);
      oval(0, 6.4, 4.6, 1.75, "#ed85704d");
      if (shut > 0.78)
        path("M-4 1 Q0 " + (5 - 8 * happy) + " 4 1", null, ink, 1.45);
      else {
        g.rotate(-i * angry * 0.26);
        g.scale(1, (1 - shut) * (1 - 0.32 * angry));
        oval(
          0,
          0,
          4.55,
          5.85,
          grad(-5, 5, "#3d2928", "#75533b", "#c39351"),
          0,
          ink,
        );
        oval(0.3, -0.7, 2.85, 4.6, "#33262a");
        path("M-4.6 -2 Q-1 -8.3 4.4 -3", null, ink, 1.4);
        oval(-1.4, -2.75, 1.47, 1.56, "#fffdf1");
        oval(1.9, 2.4, 0.76, 0.84, white);
      }
      g.restore();
    }
    g.translate(gaze, 0);
    for (let i of [-1, 1])
      for (let j = 0; j < 3; j++) {
        path(
          "M" +
            i * 9 +
            " " +
            (8 + j * 1.8) +
            "q" +
            i * 10 +
            " " +
            (j * 2 - 3) +
            " " +
            i * (20 - j * 1.5) +
            " " +
            (j * 4 - 4),
          null,
          "#764634a6",
          0.65,
        );
      }
    path("M-3 7 Q0 5 3 7 Q0 12 -3 7", "#ee8c86", "#ad645b", 0.65);
    path("M-4 11 Q-1 13 0 10 Q1 13 4 11", null, ink, 0.9);
    if (yawn > 0.05)
      oval(
        0,
        13,
        3 * yawn,
        1 + 4 * yawn * sin(PI * clamp(m.age / (m.age + m.left))),
        ink,
      );
    if (eat > 0.4 && sin(t * 7) > 0.2) oval(0, 14, 1.7, 2, "#ef9291");
    if (groom > 0.2) oval(0, 14, 1.9, 2.4 + sin(t * 7), "#ef9291");
    g.restore();
  }
}
