const test = require("node:test");
const assert = require("node:assert/strict");
const { resolve, contains, scene, Home } = require("./windows/monitors");
const primary = { id: 0, size: { width: 1920, height: 1080 }, scaleFactor: 1 };
const left = {
  id: 9,
  label: "Left",
  size: { width: 1600, height: 900 },
  bounds: { x: -1600, y: -400, width: 1600, height: 900 },
  workArea: { x: -1560, y: -370, width: 1560, height: 870 },
  scaleFactor: 1.5,
};
const both = [primary, left];

test("prefer secondary, retain explicit primary, recover disconnected preference", () => {
  assert.equal(resolve([primary], primary).active, primary);
  const saved = resolve(both, primary);
  assert.equal(saved.active, left);
  assert.match(saved.options[1].label, /2400×1350/);
  const offline = resolve([primary], primary, saved.id);
  assert.equal(offline.active, primary);
  assert.equal(offline.id, left.id);
  assert.equal(resolve(both, primary, offline.id).active, left);
  assert.equal(resolve(both, primary, 0).active, primary);
});
test("all monitors stays on a real display even after unplugging", () => {
  assert.equal(resolve(both, primary, "all", 9).active, left);
  assert.equal(resolve([primary], primary, "all", 9).active, primary);
});
test("negative coordinates, mixed DPI and inset taskbars", () => {
  const origin = { x: -2400, y: -600 };
  assert.equal(contains(left.workArea, { x: -1580, y: 0 }), false);
  assert.equal(contains(left.workArea, { x: -1560, y: -370 }), true);
  assert.equal(contains(left.workArea, { x: 0, y: 0 }), false);
  assert.deepEqual(scene(left, origin, [1, -2400, -255, -300, 700]).area, {
    x: -1560,
    y: -170,
    width: 1360,
    height: 636,
  });
  assert.equal(scene(left, origin, [1, 0, 0, 1920, 1080]).area, null);
  assert.equal(scene(left, origin, [1, -2400, -600, 0, 750]).hide, true);
});
test("stays with one window through focus changes, moves only on a later walk", () => {
  const home = new Home(),
    a = { id: 11, area: { x: 0, y: 0, width: 640, height: 400 } },
    b = { id: 22, area: { x: 640, y: 200, width: 500, height: 360 } };
  assert.equal(home.update(0, a, {}, false), a.area);
  assert.ok(home.until >= 1800000 && home.until <= 3600000);
  a.area.y = 70;
  for (let i = 1; i < 1800; i++)
    assert.equal(home.update(i * 1000, b, a, true), a.area);
  assert.equal(home.update(home.until, b, a, false), a.area);
  assert.equal(home.update(home.until, b, a, true), b.area);
  assert.equal(
    home.update(home.until - 10, a, { id: b.id, area: null }, true),
    null,
  );
  assert.equal(home.update(home.until - 5, a, {}, true), null);
});
