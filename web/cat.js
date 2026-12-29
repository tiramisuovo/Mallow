// Local coordinates: paws on y=0, nose to the right.
class Cat {
  constructor() {
    this.pose = {};
    this.phase = 0;
    this.next = 1;
    this.ear = 2;
  }
  draw(ctx, m, x, y, z, dt) {
    const a = m.a,
      t = m.t,
      s = m.s,
      sin = Math.sin,
      cos = Math.cos;
    const mix = (name, target, rate = 6) =>
      (this.pose[name] =
        (this.pose[name] || 0) +
        (Number(target) - (this.pose[name] || 0)) * (1 - Math.exp(-dt * rate)));
    const sleep = mix("sleep", a === "sleep"),
      sit = mix("sit", ["sit", "yawn", "groom", "blink", "swat"].includes(a)),
      stretch = mix("stretch", a === "stretch"),
      roll = mix("roll", a === "roll"),
      held = mix("held", a === "held");
    const groom = mix("groom", a === "groom"),
      sniff = mix("sniff", a === "sniff" || a === "hunt"),
      happy = mix("happy", a === "blink" || a === "roll");
    const move = mix("move", clamp(Math.abs(m.stride ?? m.speed) * 7), 12),
      run = mix("run", clamp(Math.abs(m.stride ?? m.speed) * 2 - 0.5));
    const angry = mix("angry", s.anger > 0.65),
      breath = sin(t * 2.3 + 0.5 * sin(t * 0.8));
    this.phase += dt * (5 + 17 * Math.abs(m.stride ?? m.speed));
    const q = this.phase,
      bob = move * (2 + run * 3) * cos(q * 2);
    if (t > this.next) {
      this.closed = t;
      this.next = t + 2 + Math.random() * 6;
    }
    if (t > this.ear) {
      this.flick = t;
      this.ear = t + 1 + Math.random() * 9;
    }
    const [fur, dark, cream, inside] = [
      ["#df894c", "#aa5432", "#fff0d5", "#faaf91"],
      ["#73798a", "#414457", "#fff4e7", "#eb9d97"],
      ["#493e48", "#302937", "#f3dcc9", "#bc817a"],
    ][s.coat];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(z * m.face, z);
    function oval(x, y, w, h, color, r = 0) {
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, r, 0, 7);
      ctx.fillStyle = color;
      ctx.fill();
    }
    function path(d, color, width) {
      let p = new Path2D(d);
      if (width) {
        ctx.lineCap = ctx.lineJoin = "round";
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke(p);
      } else {
        ctx.fillStyle = color;
        ctx.fill(p);
      }
    }
    oval(0, 0, 48, 4, "rgba(72,36,22," + 0.15 * (1 - held) + ")");
    ctx.translate(0, -27 * held - 28 * roll);
    ctx.translate(0, -19);
    ctx.rotate(roll * 2.9);
    ctx.translate(0, 19);
    let hip = -30 + 12 * sleep + 7 * sit - 11 * stretch + bob,
      shoulder = -31 + 13 * sleep - 12 * sit + 15 * stretch + 6 * sniff + bob;
    let tx = -57 + 8 * sin(t * 1.4) + 20 * sit,
      ty = -53 - 12 * sin(t * 1.7) + 41 * sleep + 23 * run + 19 * sit;
    for (let [color, width] of [
      [fur, 11],
      [dark, 11.2],
      [cream, 11.5],
    ]) {
      let f = color === fur ? 1 : color === dark ? 0.38 : 0.19;
      let endX = tx + (-78 + 32 * sit + 10 * sin(t) - tx) * f;
      let endY = ty + (-5 - ty) * f;
      if (color === fur)
        path(
          "M-20 " +
            hip +
            " Q-55 " +
            (hip + 25) +
            " " +
            (-59 + 18 * sit) +
            " " +
            ((hip + ty) / 2 + 12) +
            " Q-69 " +
            (ty - 9) +
            " " +
            tx +
            " " +
            ty,
          color,
          width,
        );
      else
        oval(
          tx + (tx - endX) * -0.22,
          ty + f * 3,
          width * 0.52,
          width * (f + 0.28),
          color,
        );
    }
    function leg(front, back) {
      const phase = q + (front ? 1.45 : 0) + (back ? Math.PI - run * 2.4 : 0);
      let base = front ? 16 : -20,
        top = front ? shoulder : hip;
      let px =
        base +
        (back ? -5 : 4) +
        move * (13 + 8 * run) * sin(phase) +
        sleep * (front ? 5 : 16) +
        sit * (front ? 3 : 18) +
        (front ? 18 : -5) * stretch;
      let py = -5 - Math.max(0, cos(phase)) * move * 10 + held * 16;
      px += (m.air || 0) * (front ? 9 : -7);
      py -= (m.air || 0) * (front ? 10 : 6);
      if (front && !back) {
        let lift =
          groom * (0.85 + 0.12 * sin(t * 7)) +
          mix("swat", a === "swat", 14) * (0.65 + 0.32 * sin(t * 16));
        py -= lift * 36;
        px += lift * 24 - groom * 16;
        py += groom * 7;
      }
      let color = back ? dark : fur;
      path(
        "M" +
          base +
          " " +
          top +
          " Q" +
          (base + (front ? -3 : 10)) +
          " " +
          top * 0.48 +
          " " +
          px +
          " " +
          py,
        color,
        front ? 12 : 16,
      );
      oval(px + 2, py, 8, 5, back ? "#dab699" : cream);
    }
    leg(false, true);
    leg(true, true);
    path(
      "M-19 " +
        hip +
        " Q0 " +
        ((hip + shoulder) / 2 + 5 * run * sin(q)) +
        " 18 " +
        shoulder,
      fur,
      34 + breath * 1.4,
    );
    oval(-19, hip, 20, 18 + breath, fur);
    oval(17, shoulder + 4, 12, 14 + breath, cream);
    for (let i = -1; i <= 1; i++)
      oval(
        -6 + i * 9,
        (hip + shoulder) / 2 - 10,
        2.8,
        7 - Math.abs(i) * 2,
        dark,
        -0.25,
      );
    leg(false, false);
    leg(true, false);
    oval(-21, hip + 5, 16, 14, fur);
    ctx.translate(
      28 - 10 * sit + 8 * stretch - 5 * sleep,
      shoulder -
        15 +
        13 * sleep +
        9 * stretch +
        10 * sniff +
        groom * (7 + 3 * sin(t * 7)) +
        breath,
    );
    ctx.rotate(
      0.045 * sin(t * 1.9) +
        0.28 * sniff +
        0.26 * groom -
        0.19 * happy -
        0.24 * mix("yawn", a === "yawn"),
    );
    for (let i of [-1, 1]) {
      ctx.save();
      ctx.translate(i * 14, -10);
      ctx.rotate(
        i *
          (0.16 +
            0.95 * angry +
            0.24 * sleep +
            (i === 1 ? 0.32 : 0) *
              Math.exp(-10 * Math.abs(t - (this.flick || -2)))),
      );
      path("M-9 3 Q-7 -20 0 -20 Q5 -19 10 4Z", fur);
      path("M-6 0 Q0 -28 6 0Z", inside);
      ctx.restore();
    }
    oval(0, 0, 25, 21, fur);
    for (let i of [-1, 0, 1])
      oval(i * 6, -16, 2, 5 - Math.abs(i), dark, i * 0.16);
    oval(5, 10, 17, 11, cream);
    const shut = Math.max(
      sleep,
      happy,
      clamp(1 - Math.abs(t - (this.closed ?? -5) - 0.1) * 10),
    );
    const ink = "#382830";
    for (let i of [-1, 1]) {
      const u = 5 + i * 10;
      if (shut > 0.78)
        path("M" + (u - 4) + " 2 q4 " + (4 - 8 * happy) + " 8 0", ink, 1.8);
      else {
        oval(
          u,
          1,
          3.35,
          5 * (1 - shut) * (1 - 0.5 * angry),
          ink,
          -i * angry * 0.5,
        );
        oval(u + 1, 0, 1, 1, "white");
      }
      for (let j = 0; j < 2; j++)
        path(
          "M" +
            (6 + 11 * i) +
            " " +
            (9 + j * 3) +
            " l" +
            14 * i +
            " " +
            (j * 4 - 2),
          "#62433999",
          0.9,
        );
    }
    oval(6, 7, 3, 2, "#a55b54");
    path("M1 11 q3 2 5 -1 q2 3 5 1", ink, 1.1);
    if (a === "yawn")
      oval(
        6,
        14,
        4,
        1 + 6 * Math.sin((Math.PI * m.age) / (m.age + m.left)),
        ink,
      );
    if (a === "groom") oval(7, 14, 2, 3 + 2 * sin(t * 7), inside);
    ctx.restore();
  }
}
