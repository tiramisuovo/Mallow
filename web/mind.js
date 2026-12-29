const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const id = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
function fresh() {
  return {
    version: 1,
    cat: id(),
    traits: Array.from({ length: 3 }, () => 0.2 + 0.7 * Math.random()),
    history: {},
    state: {
      time: Date.now(),
      energy: 0.68,
      anger: 0,
      x: 0.52,
      action: "sit",
      coat: 0,
      coatTime: 0,
    },
  };
}
const actions =
  "sit walk run groom sleep stretch yawn sniff zoom hunt play seek avoid swat blink roll held watch stalk startle pounce knead scratch climb hide peek tail eat".split(
    " ",
  );
function validate(d) {
  const valid = (k) => typeof k === "string" && /^[a-f0-9]{24}$/.test(k);
  const s = d.state,
    unit = (x) => Number.isFinite(x) && x >= 0 && x <= 1;
  if (
    !Number.isSafeInteger(s.coatTime) ||
    s.coatTime < 0 ||
    s.coatTime > Date.now() + 60000 ||
    d.version !== 1 ||
    !valid(d.cat) ||
    !Array.isArray(d.traits) ||
    d.traits.length !== 3 ||
    !d.traits.every(unit) ||
    ![0, 1, 2].includes(s.coat) ||
    ![s.energy, s.anger, s.x].every(unit) ||
    !Number.isSafeInteger(s.time) ||
    s.time < 0 ||
    s.time > Date.now() + 60000 ||
    !actions.includes(s.action) ||
    (d.likes !== undefined &&
      (!d.likes ||
        typeof d.likes !== "object" ||
        Array.isArray(d.likes) ||
        !Object.entries(d.likes).every(
          ([key, value]) =>
            /^[a-f0-9]{24}:[a-z]{1,20}$/.test(key) &&
            Number.isSafeInteger(value) &&
            value >= 0,
        ))) ||
    !d.history ||
    typeof d.history !== "object" ||
    Array.isArray(d.history) ||
    !Object.entries(d.history).every(
      ([k, v]) =>
        valid(k) &&
        Array.isArray(v) &&
        v.length === 7 &&
        v.every((n) => Number.isSafeInteger(n) && n >= 0),
    )
  )
    throw Error("Invalid cat file");
  return d;
}
// Independent grow-only counters for each installation. Snapshot ties use canonical field order.
function merge(a, b) {
  validate(b);
  if (a.cat !== b.cat) throw Error("Different cat");
  const history = { ...a.history };
  for (const [k, v] of Object.entries(b.history))
    history[k] = v.map((n, i) => Math.max(n, history[k]?.[i] || 0));
  const likes = { ...a.likes };
  for (const [k, v] of Object.entries(b.likes || {}))
    likes[k] = Math.max(likes[k] || 0, v);
  const x = a.state,
    y = b.state;
  const rank = (s) => JSON.stringify([s.energy, s.anger, s.x, s.action]);
  const latest =
    x.time === y.time ? (rank(x) > rank(y) ? x : y) : x.time > y.time ? x : y;
  const appearance =
    x.coatTime === y.coatTime
      ? x.coat > y.coat
        ? x
        : y
      : x.coatTime > y.coatTime
        ? x
        : y;
  return {
    ...a,
    likes,
    history,
    state: { ...latest, coat: appearance.coat, coatTime: appearance.coatTime },
  };
}
class Mind {
  constructor(data, device) {
    this.data = data;
    this.device = device;
    this.s = data.state;
    this.t = 0;
    this.recent = [];
    this.queue = [];
    this.nap = "tuck";
    this.cool = {};
    this.face = 1;
    this.goal = this.s.x;
    this.speed = 0;
    this.enter("sit", 4);
    this.wake(Date.now());
  }
  prefer(key) {
    const likes = (this.data.likes ??= {}),
      k = this.device + ":" + key;
    likes[k] = (likes[k] || 0) + 1;
  }
  bias(key) {
    let n = 0;
    for (const [k, v] of Object.entries(this.data.likes || {}))
      if (k.endsWith(":" + key)) n += v;
    return 1 + (1.6 * n) / (n + 9);
  }
  sequence(...steps) {
    this.queue = steps;
    this.advance();
  }
  advance() {
    const [a, d, x] = this.queue.shift();
    this.enter(a, d, x);
  }
  wake(now) {
    this.queue = [];
    this.visit = null;
    const s = this.s,
      dt = Math.max(0, now - s.time) / 1000;
    s.energy += (0.82 - s.energy) * (1 - Math.exp(-dt / 3600));
    s.anger *= Math.exp(-dt / 50);
    this.enter(
      dt < 900 && s.action === "sleep"
        ? "sleep"
        : dt > 1800
          ? "stretch"
          : "sit",
      dt > 1800 ? 3 : 8,
    );
    s.time = now;
  }
  save() {
    this.s.time = Date.now();
    this.s.action = this.a;
    return this.data;
  }
  count(i) {
    (this.data.history[this.device] ??= Array(7).fill(0))[i]++;
  }
  totals() {
    return Object.values(this.data.history).reduce(
      (a, v) => a.map((n, i) => n + v[i]),
      Array(7).fill(0),
    );
  }
  enter(a, d, x = this.s.x) {
    this.recent.unshift(a);
    this.recent.length = Math.min(5, this.recent.length);
    if (["zoom", "tail", "yawn", "roll", "pounce"].includes(a))
      this.cool[a] = this.t + 18 + 40 * Math.random();
    if (a === "sleep") {
      this.nap = ["curl", "side", "loaf", "tuck"][
        Math.floor(Math.random() * 4)
      ];
      this.count(Math.round(this.s.x * 4));
    }
    this.a = a;
    this.age = 0;
    this.left = d;
    this.goal = clamp(x);
    this.bug = null;
  }
  touch(kind, x, toy) {
    this.queue = [];
    this.visit = null;
    this.tracking = null;
    let s = this.s;
    if (kind === "drop") {
      s.x = clamp(x);
      this.count(Math.round(s.x * 4));
      this.enter("sit", 3);
      return;
    }
    if (kind === "hold") {
      s.anger = clamp(s.anger + (this.a === "sleep" ? 0.8 : 0.13));
      this.enter("held", Infinity);
      return;
    }
    s.anger = clamp(
      s.anger + (this.a === "sleep" ? 0.76 : kind === "play" ? 0.045 : 0.16),
    );
    if (s.anger > 0.73) {
      this.enter(
        Math.random() < 0.4 ? "swat" : "avoid",
        2,
        s.x > 0.5 ? 0.06 : 0.94,
      );
      return;
    }
    if (kind === "play") {
      this.count(6);
      if (toy) this.prefer(toy);
      this.enter("play", 5, x);
    } else if (kind === "pet") {
      this.count(5);
      this.enter(
        Math.random() < this.data.traits[1] * 0.35 ? "roll" : "blink",
        3,
      );
    } else {
      this.face = x > s.x ? 1 : -1;
      this.enter("seek", 4, x);
    }
  }
  choose(env) {
    if (this.queue.length) return this.advance();
    this.visit = null;
    this.tracking = null;
    const { x, energy: e, anger: r } = this.s,
      [c, l, p] = this.data.traits,
      h = this.totals(),
      rand = Math.random;
    const affinity = l + (0.3 * h[5]) / (20 + h[5]),
      fun = p + (0.3 * h[6]) / (20 + h[6]);
    const dusk = Math.abs(env.hour - 18) < 2 || Math.abs(env.hour - 6) < 2;
    const fav = h.slice(0, 5).indexOf(Math.max(...h.slice(0, 5))) / 4;
    if (this.a === "tail")
      return this.sequence(["sit", 2], ["groom", 4 + rand() * 4]);
    if (this.a === "zoom")
      return this.sequence(["watch", 2], ["sit", 8 + rand() * 12]);
    if (this.a === "sleep")
      return this.enter(rand() < 0.5 ? "yawn" : "stretch", 3);
    if (this.a === "walk" && rand() < 0.65)
      return this.enter("sniff", 2 + rand() * 3);
    if (e < 0.13) return this.enter("sleep", 60 + rand() * 100);
    const options = [
      ["sit", 3, 14, 30],
      ["watch", c * 2.5, 6, 10],
      ["blink", affinity, 0.9, 1],
      ["tail", fun * e * (env.span > 270 ? 1.3 : 0.5), 2.2, 1.1],
      ["roll", affinity * (1 - r) * 0.45, 2, 1],
      ["walk", 2 * c + 1, 10, 4, rand()],
      [
        "walk",
        c * 3,
        10,
        2,
        env.objects[Math.floor(rand() * env.objects.length)],
      ],
      ["walk", env.light * 2, 12, 1, env.sun],
      ["walk", Math.max(...h.slice(0, 5)) ? 1.6 : 0, 10, 1, fav],
      ["groom", 1.4, 4, 7],
      ["stretch", 0.65, 2, 2],
      ["yawn", 1 - e, 2, 1],
      ["sleep", (1 - e) ** 2 * 8 + (!env.light ? 0.7 : 0), 40, 135],
      [
        "zoom",
        fun * e * (dusk ? 1.2 : 0.25) * (env.span > 350 ? 1.5 : 0.6),
        4,
        6,
        1 - x,
      ],
      ["hunt", fun * e * 1.2, 4, 6, rand()],
      ["run", e * 0.6, 3, 2, rand()],
      ["seek", affinity * (1 - r) * 2, 7, 5, env.cursor ?? 0.5],
      ["avoid", r * 4, 3, 2, x > 0.5 ? 0.1 : 0.9],
    ];
    for (const opt of options) {
      if (opt[0] === "walk" || opt[0] === "seek") opt[1] *= 0.7;
      if (["walk", "run", "zoom", "hunt", "tail", "seek"].includes(opt[0]))
        opt[1] *= env.activity ?? 1;
      if (["sit", "watch"].includes(opt[0])) {
        opt[2] /= env.activity ?? 1;
        opt[3] /= env.activity ?? 1;
      }
      if (this.cool[opt[0]] > this.t) opt[1] = 0;
      else if (this.recent.includes(opt[0])) opt[1] *= 0.29;
    }
    let n =
      rand() * options.reduce((v, o) => v + (o[0] === this.a ? 0 : o[1]), 0);
    for (let [a, w, d, j, g] of options)
      if (a !== this.a && (n -= w) < 0) {
        this.enter(a, d + j * rand(), g);
        if (a === "sit") this.count(Math.round(x * 4));
        return;
      }
  }
  step(dt, env) {
    const s = this.s;
    this.t += dt;
    env.world?.tick(this, env, dt);
    this.age += dt;
    this.left -= dt;
    if (this.left <= 0) this.choose(env);
    const a = this.a;
    if (a === "held") return (this.speed = 0);
    if (a === "seek" && env.cursor != null && this.age > 1)
      this.goal = env.cursor;
    if (a === "tail") {
      this.goal = clamp((this.center ??= s.x) + 0.058 * Math.sin(this.age * 5));
    } else this.center = null;
    if (a === "hunt") {
      this.goal = clamp(this.goal + dt * 0.65 * Math.sin(this.t * 4));
      this.bug = this.goal;
    }
    const delta = this.goal - s.x,
      fast = [
        "zoom",
        "run",
        "avoid",
        "hunt",
        "play",
        "pounce",
        "tail",
      ].includes(a);
    const limit = Math.min(
      fast ? 1.25 : 0.36,
      (fast ? 420 : 85) / (env.span || 470),
    );
    let v = clamp(delta * 4, -limit, limit) * (env.pace ?? 1);
    if (
      ![
        "zoom",
        "run",
        "avoid",
        "hunt",
        "play",
        "walk",
        "seek",
        "stalk",
        "pounce",
        "tail",
      ].includes(a)
    )
      v = 0;
    if (a === "stalk") v *= 0.53;
    this.speed += (v - this.speed) * (1 - Math.exp(-dt * 10));
    this.stride = (this.speed * (env.span || 470)) / 470;
    if (Math.abs(this.speed) > 0.013) this.face = Math.sign(this.speed);
    s.x = clamp(s.x + this.speed * dt);
    if (Math.abs(delta) < 0.025) {
      if (a === "zoom") this.goal = s.x > 0.5 ? 0.04 : 0.96;
      if (a === "walk" || (a === "run" && !this.tracking?.pursue))
        this.left = Math.min(this.left, 0.5);
      if (a === "play" && this.age > 0.4)
        this.sequence(["pounce", 0.68, this.goal], ["swat", 0.66]);
    }
    s.energy = clamp(
      s.energy + dt * (a === "sleep" ? 0.007 : fast ? -0.018 : -0.0015),
    );
    s.anger = clamp(s.anger - dt * 0.026);
  }
}
if (typeof module !== "undefined")
  module.exports = { Mind, fresh, merge, validate, clamp };
