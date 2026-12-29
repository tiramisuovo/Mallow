const test = require("node:test"),
  assert = require("node:assert/strict");
const { shapes, obstacle, Motion } = require("./web/physics");
const { World, trajectory } = require("./web/world");
const { fresh, Mind } = require("./web/mind");
test("both approaches and departures clear solid rims, including at 10 fps", () => {
  for (const kind in shapes)
    for (const dt of [0.1, 1 / 60])
      for (const sign of [-1, 1]) {
        const motion = new Motion(),
          o = obstacle({ kind, x: 0.5 }, 600);
        let x = 300 + sign * 280;
        function step(goal) {
          const next =
            x + Math.sign(goal - x) * Math.min(Math.abs(x - goal), 420 * dt);
          x = motion.move(dt, x, next, 600, o, 350, goal);
          const distance = Math.abs(x - 300);
          if (distance < o.gap - 0.01 && distance > 0.01)
            assert.ok(motion.h >= o.rim - 0.001, kind + " crossed a rim");
          assert.ok(motion.h >= 0);
        }
        for (let i = 0; i < Math.ceil(3 / dt); i++) step(300);
        if (o.wall) {
          assert.equal(Math.abs(x - 300), o.gap);
          continue;
        }
        assert.equal(motion.support, o.f);
        assert.equal(motion.h, o.top);
        for (let i = 0; i < Math.ceil(3 / dt); i++) step(300 - sign * 275);
        assert.equal(motion.h, 0);
        assert.equal(x, 300 - sign * 275);
      }
});
test("released kitten accelerates, lands, and falls again when a surface disappears", () => {
  const a = new Motion();
  a.move(0.01, 0, 0, 600, null, 400, 0, 0, { x: 0, h: 250 });
  a.move(0.1, 0, 0, 600, null, 400, 0);
  assert.equal(a.h, 242);
  a.move(0.1, 0, 0, 600, null, 400, 0);
  assert.equal(a.h, 218);
  for (let i = 0; i < 10; i++) a.move(0.1, 0, 0, 600, null, 400, 0);
  assert.equal(a.h, 0);
  const o = obstacle({ kind: "shelf", x: 0.5 }, 600);
  a.move(0.05, 0, 300, 600, o, 400, 300, 0, { x: 300, h: 220 });
  for (let i = 0; i < 40; i++) a.move(0.05, 300, 300, 600, o, 400, 300);
  assert.equal(a.h, 73);
  a.move(0.05, 300, 300, 600, null, 400, 300);
  assert.ok(a.h > 0 && a.h < 73);
});
test("butterfly release triggers a sustained chase with both high and low flight", () => {
  const m = new Mind(fresh(), "a".repeat(24)),
    world = new World();
  const env = {
    world,
    span: 320,
    hour: 5,
    objects: [0.1],
    light: 0.7,
    sun: 0.4,
  };
  world.next = 100;
  world.spawn(m, "butterfly");
  const e = world.event;
  Object.assign(e, trajectory(e, 0));
  world.react(m, e, true);
  let run = 0,
    min = 1,
    max = 0;
  for (let i = 0; i < 160; i++) {
    m.step(0.05, env);
    min = Math.min(min, e.level);
    max = Math.max(max, e.level);
    if (m.a === "run") run++;
  }
  assert.ok(
    run > 95 && min < 0.4 && max > 0.69 && max < 0.79,
    JSON.stringify({ run, min, max }),
  );
});
test("spring compresses, rises forward, tucks and settles on the shelf", () => {
  const motion = new Motion(),
    o = obstacle({ kind: "shelf", height: 140, x: 0.5 }, 600);
  let x = 130,
    crouch = false,
    forward = false,
    rise = false,
    fall = false;
  for (let i = 0; i < 160 && !motion.support; i++) {
    x = motion.move(1 / 60, x, x + 2, 600, o, 380, 300);
    if (!motion.h && motion.compress > 0.4) crouch = true;
    if (motion.h > 10 && motion.h < 130 && x > 131) forward = true;
    if (motion.pitch < -0.05) rise = true;
    if (motion.pitch > 0.05) fall = true;
  }
  assert.ok(crouch && forward && rise && fall);
  assert.equal(motion.support, o.f);
  assert.ok(motion.compress > 0);
});
