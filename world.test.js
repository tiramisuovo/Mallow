const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Mind, fresh, merge, validate } = require("./web/mind");
const { World, encounters, furnishings, trajectory } = require("./web/world");
function setup() {
  const mind = new Mind(fresh(), "a".repeat(24)),
    world = new World();
  const env = {
    span: 450,
    hour: 15,
    sun: 0.65,
    light: 1,
    objects: [0.1, 0.45, 0.9],
    world,
  };
  world.resize(400, 760, 1);
  return { mind, world, env };
}
test("every furniture sequence reaches its poses, keeps the prop and learns its preference", () => {
  for (const [k, steps] of Object.entries(furnishings)) {
    const { mind: m, world: w, env } = setup();
    w.place(m, k);
    w.visit(m, env);
    const item = w.item,
      seen = new Set();
    for (let j = 0; j < 1800 && m.visit; j++) {
      m.step(0.05, env);
      assert.equal(w.item, item);
      seen.add(m.a);
    }
    assert.equal(m.visit, null);
    for (const [pose] of steps) assert.ok(seen.has(pose), k + " " + pose);
    assert.ok(m.bias(k) > 1);
    validate(m.save());
  }
});
test("toy and furniture preferences merge with legacy files and survive repeated imports", () => {
  const { mind: m } = setup(),
    legacy = structuredClone(m.data);
  const b = new Mind(structuredClone(legacy), "b".repeat(24));
  b.prefer("box");
  m.touch("play", 0.65, "mouse");
  const a = merge(m.save(), b.save());
  assert.deepEqual(merge(merge(legacy, a), a), a);
  assert.deepEqual(merge(b.data, m.data), a);
  assert.throws(() => validate({ ...a, likes: { box: -2 } }));
});
test("events move, expire, are bounded and cannot wake sleeping cats", () => {
  for (const k of Object.keys(encounters)) {
    const { world: w, mind: m, env } = setup();
    w.next = 1000;
    w.spawn(m, k);
    m.enter("sleep", 100);
    const e = w.event;
    const trail = new Set();
    for (let j = 0; j < 100; j++) {
      const pos = trajectory(e, j / 100);
      assert.ok(pos.level >= 0 && pos.level <= 1 && pos.x >= 0 && pos.x <= 1);
      trail.add(JSON.stringify(pos));
    }
    assert.ok(trail.size > 25, k);
    for (let j = 0; j < 440; j++) m.step(0.05, env);
    assert.equal(m.a, "sleep");
    assert.equal(w.event, null);
    assert.ok(w.cool[k] > m.t);
  }
});
test("playing interrupts furniture use and cancels the old sequence", () => {
  const { world: w, mind: m, env } = setup();
  w.place(m, "platform");
  w.visit(m, env);
  m.touch("hold");
  for (let j = 0; j < 120; j++) m.step(0.05, env);
  assert.equal(m.a, "held");
  assert.equal(m.queue.length, 0);
  m.touch("drop", 0.5);
  w.spawn(m, "mouse");
  m.step(0.05, env);
  w.react(m, w.event, true);
  const seen = new Set();
  for (let j = 0; j < 80; j++) {
    m.step(0.05, env);
    seen.add(m.a);
  }
  assert.ok(seen.has("pounce") && seen.has("swat"));
});
test("a day of autonomous choices respects compact mode, cooldowns and valid saves", () => {
  const { world: w, mind: m, env } = setup();
  w.resize(210, 220, 1);
  const prev = {},
    seen = new Set(),
    naps = new Set();
  let last = null;
  for (let j = 0; j < 864000; j++) {
    env.hour = j / 36000;
    m.step(0.1, env);
    if (j % 500 === 0) validate(m.save());
    if (m.a === "sleep") naps.add(m.nap);
    if (w.event && last !== w.event) {
      const k = w.event.kind;
      assert.ok(!prev[k] || m.t >= prev[k]);
      prev[k] = w.cool[k];
      last = w.event;
      seen.add(k);
    }
    assert.equal(w.item, null);
  }
  assert.equal(naps.size, 4);
  assert.equal(seen.size, Object.keys(encounters).length);
});
test("an unsolicited mouse triggers pursuit even at low playfulness", () => {
  const { world, mind: m, env } = setup();
  m.s.anger = 0.95;
  m.enter("sit", 40);
  world.spawn(m, "mouse");
  m.step(0.05, env);
  assert.equal(m.tracking, world.event);
  assert.equal(m.a, "run");
  assert.equal(world.event.pursue, true);
});
test("pace changes travel distance independently of activity", () => {
  function travel(pace) {
    const { mind: m, env } = setup();
    delete env.world;
    env.pace = pace;
    m.s.x = 0.1;
    m.enter("walk", 5, 0.9);
    for (let i = 0; i < 20; i++) m.step(0.05, env);
    return m.s.x;
  }
  assert.ok(travel(0.65) < travel(1) && travel(1) < travel(1.4));
});
test("relaxed activity extends quiet time without changing the clock", () => {
  const duration = (activity) => {
    const { mind, env } = setup();
    env.activity = activity;
    mind.enter("blink", 1);
    const random = Math.random;
    try {
      Math.random = () => 0.001;
      mind.choose(env);
      assert.equal(mind.a, "sit");
      return mind.left;
    } finally {
      Math.random = random;
    }
  };
  assert.ok(duration(0.5) > duration(1) && duration(1) > duration(1.6));
});
