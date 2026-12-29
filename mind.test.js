const test = require("node:test");
const assert = require("node:assert/strict");
const { Mind, merge, fresh, validate } = require("./web/mind");
const A = "1".repeat(24),
  B = "2".repeat(24);
test("weeks away restore calm and energy, preserving personality and habits", () => {
  const d = fresh();
  const m = new Mind(d, A);
  m.touch("pet");
  d.state.anger = 1;
  d.state.energy = 0;
  const before = structuredClone(d);
  m.wake(d.state.time + 86400000 * 35);
  assert.ok(d.state.anger < 0.01 && d.state.energy > 0.8);
  assert.deepEqual(d.history, before.history);
  assert.deepEqual(d.traits, before.traits);
});
test("sleep interruption, excessive touch and recovery", () => {
  const m = new Mind(fresh(), A);
  m.enter("sleep", 40);
  m.touch("pet");
  assert.ok(["swat", "avoid"].includes(m.a));
  m.wake(m.s.time + 600000);
  m.touch("pet");
  assert.ok(["blink", "roll"].includes(m.a));
  for (let i = 0; i < 6; i++) m.touch("tap", 0.2);
  assert.ok(["swat", "avoid"].includes(m.a));
});
test("two offline branches converge and reimport does not duplicate habits", () => {
  const d = fresh(),
    a = new Mind(d, A),
    b = new Mind(structuredClone(d), B);
  a.touch("pet");
  b.touch("play", 0.4);
  b.touch("drop", 1);
  const x = merge(a.save(), b.save()),
    y = merge(b.data, a.data);
  assert.deepEqual(x, y);
  assert.deepEqual(merge(x, y), x);
  assert.deepEqual(new Mind(x, A).totals(), [0, 0, 0, 0, 1, 1, 1]);
  assert.throws(() => merge(d, fresh()));
  assert.throws(() => validate({ ...d, history: { invalid: [] } }));
});
test("bounded state across two simulated hours at different times of day", () => {
  const m = new Mind(fresh(), A),
    seen = new Set();
  for (let i = 0; i < 144000; i++) {
    m.step(0.05, {
      hour: i / 6000,
      objects: [0.1, 0.45, 0.9],
      light: 0.7,
      sun: 0.5,
      span: i % 2 ? 300 : 1200,
    });
    seen.add(m.a);
    if (i % 100 === 0) validate(m.save());
  }
  assert.ok(seen.size >= 8);
  assert.ok(seen.has("sleep"));
});
test("pick up interrupts locomotion, drop remembers new location", () => {
  const m = new Mind(fresh(), A);
  m.touch("hold");
  m.step(0.1, {});
  assert.equal(m.a, "held");
  m.touch("drop", 0.77);
  assert.equal(m.s.x, 0.77);
  assert.equal(m.totals()[3], 1);
});
test("idle saves cannot undo explicit appearance edits", () => {
  const a = fresh(),
    b = structuredClone(a);
  a.state.coat = 2;
  a.state.coatTime = Date.now();
  b.state.time += 3000;
  assert.equal(merge(a, b).state.coat, 2);
  assert.deepEqual(merge(a, b), merge(b, a));
});
