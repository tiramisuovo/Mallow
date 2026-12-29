const limitPosition =
  typeof module !== "undefined" ? require("./mind").clamp : clamp;
// [relative weight, minimum lifetime, variation, per-kind cooldown]
const encounters = {
  butterfly: [12, 10, 3, 48],
  ladybug: [7, 10, 10, 60],
  feather: [9, 8, 5, 55],
  yarn: [8, 9, 5, 55],
  mouse: [6, 8, 7, 62],
  bubble: [7, 7, 7, 60],
  leaf: [8, 4, 2, 42],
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
  window: [
    ["watch", 9],
    ["blink", 2],
    ["sit", 12],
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
    this.next = randomRange(16, 32);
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
    const keys = Object.keys(furnishings).filter(
      (k) => k !== "window" && k !== this.lastItem,
    );
    kind ??= pick(keys, (k) => m.bias(k));
    this.lastItem = kind;
    const at = m.s.x > 0.5 ? randomRange(0.01, 0.12) : randomRange(0.88, 0.99);
    this.item = {
      kind,
      x: at,
      level: randomRange(0.45, 0.92),
      born: m.t,
      end: m.t + randomRange(42, 95),
      tryAt: m.t + randomRange(8, 17),
    };
  }
  visit(m, env) {
    const f = this.item;
    if (!f) return;
    const offset = ["post", "plant"].includes(f.kind)
      ? ((m.s.x < f.x ? -1 : 1) * (f.kind === "post" ? 59 : 80)) /
        (env.span || 470)
      : 0;
    f.goal = limitPosition(f.x + offset);
    m.visit = f;
    m.tracking = null;
    const distance = Math.abs(f.goal - m.s.x);
    m.sequence(
      [
        "walk",
        2 + distance * Math.max(3, env.span / (80 * (env.pace ?? 1))),
        f.goal,
      ],
      ["sniff", 1.4],
      ...furnishings[f.kind].map(([a, d]) => [a, d * randomRange(0.85, 1.23)]),
    );
    f.tryAt = m.t + randomRange(150, 210);
    f.rewarded = false;
  }
  spawn(m, kind) {
    const keys = Object.keys(encounters);
    kind ??= pick(keys, (k) =>
      this.cool[k] > m.t ||
      this.last.includes(k) ||
      (k === "mouse" && ["held", "sleep", "eat"].includes(m.a))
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
    if (e.kind === "mouse" && !force) {
      if (["held", "sleep", "eat"].includes(m.a)) return;
      e.seen = e.pursue = true;
      e.response = "chase";
      m.tracking = e;
      m.visit = null;
      m.queue = [];
      m.prefer("mouse");
      m.enter("run", e.duration - e.age + 0.1, e.x);
      return;
    }
    e.seen = true;
    if (
      m.a === "sleep" ||
      m.a === "held" ||
      m.a === "eat" ||
      m.visit ||
      (!force &&
        (m.queue.length ||
          ["blink", "roll", "play", "seek", "avoid", "swat"].includes(m.a)))
    )
      return;
    if (
      e.kind === "butterfly" &&
      (force ||
        (energy > 0.14 && anger < 0.7 && Math.random() < 0.54 + 0.45 * play))
    ) {
      e.pursue = true;
      e.response = "chase";
      m.tracking = e;
      m.visit = null;
      m.queue = [];
      m.enter("watch", 1.5);
      m.prefer("butterfly");
      return;
    }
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
    if (
      this.large &&
      !this.item &&
      t >= this.change &&
      !["eat", "held"].includes(m.a)
    )
      this.place(m);
    const f = this.item;
    if (f) {
      if (env.occupied) f.end = Math.max(f.end, t + 2);
      if (m.visit) {
        f.end = Math.max(f.end, t + 2);
        if (m.a !== "walk" && !f.rewarded) {
          m.prefer(f.kind);
          f.rewarded = true;
        }
        if (["post", "plant"].includes(f.kind)) m.face = f.x > m.s.x ? 1 : -1;
      } else if (t > f.end) {
        this.item = null;
        this.change = t + randomRange(20, 48);
      } else if (
        !env.dragging &&
        t > f.tryAt &&
        !m.tracking &&
        !m.queue.length &&
        ["sit", "watch", "walk", "sniff"].includes(m.a)
      ) {
        if (Math.random() < 0.5 + m.data.traits[0] * 0.47) this.visit(m, env);
        else f.tryAt = t + 12;
      }
    }
    if (!env.dragging && !this.event && t > this.next) {
      this.spawn(m);
      this.next =
        t +
        ((this.large ? randomRange(38, 78) : randomRange(65, 125)) *
          (1.25 - m.data.traits[2] * 0.45)) /
          (env.activity ?? 1);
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
    if (env.obstacle && ["mouse", "yarn", "cup", "ladybug"].includes(e.kind)) {
      const o = env.obstacle;
      // Ground-level visitors stay on one side of the obstacle and turn back.
      e.side ??= m.s.x < o.f.x ? -1 : 1;
      const room = e.side < 0 ? o.center : env.span - o.center;
      const span = Math.max(0, room - o.gap + 22);
      const distance = span * (1 - Math.abs(1 - 2 * e.x));
      e.x = e.side < 0 ? distance / env.span : 1 - distance / env.span;
    }
    e.age = t - e.born;
    e.alpha = limitPosition(Math.min(u, 1 - u) * 10);
    if (!e.seen && (e.kind === "mouse" || e.age > 0.8)) this.react(m, e);
    if (m.tracking === e && e.pursue) {
      const dx = (e.x - m.s.x) * env.span;
      if (Math.abs(dx) > 4) m.face = Math.sign(dx);
      if (e.age > 1.25 && m.a === "watch")
        m.enter("run", e.duration - e.age + 0.1, e.x);
      if (e.kind === "mouse" && !e.hit && Math.abs(dx) < 32 && e.age > 0.45) {
        e.hit = t;
        m.sequence(
          ["pounce", 0.48, e.x],
          ["swat", 0.38],
          ["run", Math.max(0.1, e.duration - e.age - 0.86), e.x],
        );
      }
      if (m.a === "run")
        m.goal = limitPosition(
          e.x - (Math.sign(dx) * Math.min(Math.abs(dx), 22)) / env.span,
        );
      return;
    }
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
      // Slow down at each turn and dip towards paw height between climbs.
      const phase = 2 * PI * u;
      // Start and finish in a glide. Rise out of every dip with no free fall.
      x =
        0.04 +
        0.92 * (0.5 - 0.5 * cos(phase * (e.returns ? 1 : 0.5))) +
        0.019 * sin(2.2 * t + d);
      level = 0.55 - 0.19 * cos(phase * 1.65) + 0.033 * sin(t * 2.65 + d);
      angle = 0.22 * sin(t * 1.9 + d) + 0.08 * cos(t * 3);
      break;
    case "ladybug":
      level += 0.025 * sin(12 * u);
      angle = 0.16 * cos(12 * u);
      break;
    case "leaf":
      level = limitPosition(u / 0.89, 0, 1);
      x = 0.5 + 0.16 * sin(t * 2.5 + d) + 0.12 * cos(t * 0.78 + d);
      angle = 0.68 * sin(t * 2.5 + d) + 0.6 * u;
      break;
    case "feather":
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
