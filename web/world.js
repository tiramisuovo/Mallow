const limitPosition =
  typeof module !== "undefined" ? require("./mind").clamp : clamp;
// [relative weight, minimum lifetime, variation, per-kind cooldown]
const encounters = {
  butterfly: [12, 9, 7, 48],
  ladybug: [7, 10, 10, 60],
  feather: [9, 8, 5, 55],
  yarn: [8, 9, 5, 55],
  mouse: [6, 8, 7, 62],
  bubble: [7, 7, 7, 60],
  leaf: [8, 9, 5, 42],
  bird: [3, 8, 6, 110],
  cup: [4, 12, 8, 120],
  season: [2, 11, 3, 160],
  firefly: [0.85, 9, 9, 250],
};
const furnishings = {
  box: [
    ["hide", 4],
    ["peek", 4],
    ["hide", 3],
    ["peek", 2],
  ],
  bag: [
    ["sniff", 2],
    ["hide", 3],
    ["peek", 3],
  ],
  bed: [
    ["knead", 4],
    ["sleep", 42],
    ["stretch", 3],
  ],
  blanket: [
    ["knead", 6],
    ["blink", 2],
    ["sleep", 30],
  ],
  cushion: [
    ["knead", 3],
    ["sleep", 38],
  ],
  post: [
    ["scratch", 5],
    ["stretch", 2],
  ],
  platform: [
    ["climb", 1],
    ["watch", 6],
    ["groom", 6],
    ["sit", 12],
  ],
  tunnel: [
    ["hide", 3],
    ["peek", 4],
    ["swat", 1],
  ],
  plant: [
    ["sniff", 3],
    ["watch", 4],
    ["sniff", 2],
  ],
  shelf: [
    ["climb", 1],
    ["watch", 6],
    ["blink", 2],
    ["sit", 14],
  ],
};
const randomRange = (a, b) => a + (b - a) * Math.random();
function pick(items, weight) {
  const weights = items.map(weight);
  let left = Math.random() * weights.reduce((a, b) => a + b, 0);
  return items.find((k, i) => (left -= weights[i]) < 0);
}
class World {
  constructor() {
    this.next = 6 + Math.random() * 8;
    this.change = 0;
    this.cool = {};
    this.last = [];
    this.large = false;
  }
  resize(w, h, z, mode = "auto") {
    const large =
      mode !== "compact" &&
      Math.min(w, h) >= Math.max(230, 235 * z) &&
      (mode === "large" || (w >= 325 && h >= 310));
    if (!large) {
      this.item = null;
      this.change = 0;
    }
    this.large = large;
  }
  place(m, kind) {
    const keys = Object.keys(furnishings).filter((k) => k !== this.lastItem);
    kind ??= pick(keys, (k) => m.bias(k));
    this.lastItem = kind;
    const at = m.s.x > 0.5 ? randomRange(0.12, 0.35) : randomRange(0.65, 0.88);
    this.item = {
      kind,
      x: at,
      level: randomRange(0.45, 0.92),
      born: m.t,
      end: m.t + randomRange(42, 95),
      tryAt: m.t + randomRange(2, 7),
    };
  }
  visit(m, env) {
    const f = this.item;
    if (!f) return;
    const offset = ["post", "plant"].includes(f.kind)
      ? ((f.x > 0.5 ? -1 : 1) * 33) / (env.span || 470)
      : 0;
    f.goal = limitPosition(f.x + offset);
    m.visit = f;
    m.tracking = null;
    const distance = Math.abs(f.goal - m.s.x);
    m.sequence(
      ["walk", 2 + distance * Math.max(3, env.span / 80), f.goal],
      ["sniff", 1.4],
      ...furnishings[f.kind].map(([a, d]) => [a, d * randomRange(0.85, 1.23)]),
    );
    f.tryAt = m.t + 100;
    f.rewarded = false;
  }
  spawn(m, kind) {
    const keys = Object.keys(encounters);
    kind ??= pick(keys, (k) =>
      this.cool[k] > m.t || this.last.includes(k)
        ? 0
        : encounters[k][0] * m.bias(k),
    );
    if (!kind) return;
    const [, base, variation, wait] = encounters[kind];
    this.cool[kind] = m.t + wait;
    this.last = [kind, ...this.last.slice(0, 2)];
    this.event = {
      kind,
      born: m.t,
      duration: base + Math.random() * variation,
      reverse: Math.random() < 0.5,
      level: randomRange(0.3, 0.84),
      seed: Math.random() * 6,
      returns: Math.random() < 0.42,
    };
  }
  react(m, e, force = false) {
    const [curious, , play] = m.data.traits,
      { energy, anger } = m.s;
    e.seen = true;
    if (
      m.a === "sleep" ||
      m.a === "held" ||
      m.visit ||
      (!force &&
        (m.queue.length ||
          ["blink", "roll", "play", "seek", "avoid", "swat"].includes(m.a)))
    )
      return;
    const response = force
      ? "chase"
      : pick(
          ["ignore", "watch", "startle", "stalk", "chase", "inspect"],
          (k) =>
            ({
              ignore: 1.1 - curious + anger * 3 + (1 - energy),
              watch: curious * 1.35,
              startle: e.kind === "bird" ? 0.56 : 0.13,
              stalk: curious * energy * 1.8,
              chase: play * energy * 2.8 * m.bias(e.kind),
              inspect: curious * 0.9,
            })[k],
        );
    e.response = response;
    if (response === "ignore") return;
    m.tracking = e;
    m.face = e.x > m.s.x ? 1 : -1;
    if (response === "startle") m.sequence(["startle", 0.7], ["watch", 3]);
    else if (response === "watch") m.enter("watch", randomRange(2, 6));
    else if (response === "inspect") m.sequence(["walk", 4, e.x], ["sniff", 2]);
    else {
      m.prefer(e.kind);
      m.sequence(
        ["watch", 0.65],
        response === "stalk" ? ["stalk", 2.8, e.x] : ["run", 1.7, e.x],
        ["pounce", 0.68, e.x],
        ["swat", 0.7],
        ["sniff", 1.6],
      );
    }
  }
  tick(m, env, dt) {
    const t = m.t;
    if (m.visit !== this.item) m.visit = null;
    if (this.large && !this.item && t >= this.change) this.place(m);
    const f = this.item;
    if (f) {
      if (m.visit) {
        f.end = Math.max(f.end, t + 2);
        if (m.a !== "walk" && !f.rewarded) {
          m.prefer(f.kind);
          f.rewarded = true;
        }
        if (["post", "plant"].includes(f.kind)) m.face = f.x > m.s.x ? 1 : -1;
      } else if (t > f.end) {
        this.item = null;
        this.change = t + randomRange(6, 28);
      } else if (
        t > f.tryAt &&
        !m.tracking &&
        !m.queue.length &&
        ["sit", "watch", "walk", "sniff"].includes(m.a)
      ) {
        if (Math.random() < 0.5 + m.data.traits[0] * 0.47) this.visit(m, env);
        else f.tryAt = t + 12;
      }
    }
    if (!this.event && t > this.next) {
      this.spawn(m);
      this.next =
        t +
        (this.large ? randomRange(21, 48) : randomRange(38, 86)) *
          (1.25 - m.data.traits[2] * 0.45);
    }
    const e = this.event;
    if (!e) return;
    const u = (t - e.born) / e.duration;
    if (u >= 1) {
      if (m.tracking === e) m.tracking = null;
      this.event = null;
      return;
    }
    Object.assign(e, trajectory(e, u));
    e.age = t - e.born;
    e.alpha = limitPosition(Math.min(u, 1 - u) * 10);
    if (!e.seen && e.age > 0.8) this.react(m, e);
    if (m.tracking === e) {
      if (["stalk", "walk", "run", "pounce"].includes(m.a)) m.goal = e.x;
      if (m.a === "watch") m.face = e.x > m.s.x ? 1 : -1;
      if (
        ["swat", "pounce"].includes(m.a) &&
        Math.abs(e.x - m.s.x) * env.span < 62 &&
        !e.hit
      )
        e.hit = t;
    }
  }
}
function trajectory(e, u) {
  const { sin, cos, PI } = Math,
    k = e.kind,
    t = u * e.duration,
    d = e.seed;
  let x = u,
    level = e.level,
    angle = 0;
  switch (k) {
    case "butterfly":
      x = e.returns ? 0.5 - 0.48 * cos(PI * 2 * u) : u;
      level += 0.16 * sin(t * 1.75) + 0.04 * cos(t * 4);
      break;
    case "ladybug":
      level += 0.025 * sin(12 * u);
      angle = 0.16 * cos(12 * u);
      break;
    case "feather":
    case "leaf":
    case "season":
      level = u;
      x = 0.5 + 0.23 * sin(t * 1.3 + d) + 0.12 * cos(t * 0.57);
      angle = 0.9 * sin(t * 1.3);
      break;
    case "mouse":
      x = u + 0.14 * sin(t * 2.5 + d);
      level += 0.08 * sin(t * 3.2);
      break;
    case "bubble":
      level = 1 - u;
      x = 0.5 + 0.26 * cos(t * 0.8 + d);
      break;
    case "bird":
      x = limitPosition(u * 2, 0, 0.5) + limitPosition((u - 0.75) * 2, 0, 0.5);
      level -=
        0.27 * (1 - limitPosition(Math.min(u, 1 - u) * 4)) +
        0.04 * Math.abs(sin(5 * t));
      break;
    case "yarn":
      x = 1 - (1 - u) ** 2;
      angle = x * 15;
      level -= 0.12 * Math.abs(sin(t * 4)) * (1 - u) ** 3;
      break;
    case "cup":
      x = 0.34 + 0.018 * sin(6 * t) * Math.exp(-t);
      angle = 0.1 * sin(t * 6) * Math.exp(-t);
      break;
    case "firefly":
      x = 0.5 + 0.37 * cos(t + d);
      level += 0.2 * sin(2 * t);
      break;
  }
  return {
    x: limitPosition(e.reverse ? 1 - x : x),
    level: limitPosition(level, 0.03, 0.99),
    angle,
  };
}
if (typeof module !== "undefined")
  module.exports = { World, encounters, furnishings, trajectory };
