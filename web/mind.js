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
  "sit walk run groom sleep stretch yawn sniff zoom hunt play seek avoid swat blink roll held".split(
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
    this.face = 1;
    this.goal = this.s.x;
    this.speed = 0;
    this.enter("sit", 4);
    this.wake(Date.now());
  }
  wake(now) {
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
    this.a = a;
    this.age = 0;
    this.left = d;
    this.goal = clamp(x);
    this.bug = null;
  }
  touch(kind, x) {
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
    const { x, energy: e, anger: r } = this.s,
      [c, l, p] = this.data.traits,
      h = this.totals(),
      rand = Math.random;
    const affinity = l + (0.3 * h[5]) / (20 + h[5]),
      fun = p + (0.3 * h[6]) / (20 + h[6]);
    const dusk = Math.abs(env.hour - 18) < 2 || Math.abs(env.hour - 6) < 2;
    const fav = h.slice(0, 5).indexOf(Math.max(...h.slice(0, 5))) / 4;
    if (this.a === "sleep")
      return this.enter(rand() < 0.5 ? "yawn" : "stretch", 3);
    if (this.a === "walk" && rand() < 0.65)
      return this.enter("sniff", 2 + rand() * 3);
    if (e < 0.13) return this.enter("sleep", 60 + rand() * 100);
    const options = [
      ["sit", 2, 5, 18],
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
      ["sleep", (1 - e) ** 2 * 8 + (!env.light ? 0.7 : 0), 25, 110],
      ["zoom", fun * e * (dusk ? 2 : 0.45), 4, 6, 1 - x],
      ["hunt", fun * e * 2, 4, 6, rand()],
      ["run", e, 3, 2, rand()],
      ["seek", affinity * (1 - r) * 2, 7, 5, env.cursor ?? 0.5],
      ["avoid", r * 4, 3, 2, x > 0.5 ? 0.1 : 0.9],
    ];
    let n =
      rand() * options.reduce((v, o) => v + (o[0] === this.a ? 0 : o[1]), 0);
    for (let [a, w, d, j, g] of options)
      if (a !== this.a && (n -= w) < 0) {
        this.enter(a, d + j * rand(), g);
        if (a === "sleep" || a === "sit") this.count(Math.round(x * 4));
        return;
      }
  }
  step(dt, env) {
    const s = this.s;
    this.t += dt;
    this.age += dt;
    this.left -= dt;
    if (this.left <= 0) this.choose(env);
    const a = this.a;
    if (a === "held") return (this.speed = 0);
    if (a === "seek" && env.cursor != null && this.age > 1)
      this.goal = env.cursor;
    if (a === "hunt") {
      this.goal = clamp(this.goal + dt * 0.65 * Math.sin(this.t * 4));
      this.bug = this.goal;
    }
    const delta = this.goal - s.x,
      fast = ["zoom", "run", "avoid", "hunt", "play"].includes(a);
    const limit = Math.min(
      fast ? 1.25 : 0.36,
      (fast ? 420 : 85) / (env.span || 470),
    );
    let v = clamp(delta * 4, -limit, limit);
    if (!["zoom", "run", "avoid", "hunt", "play", "walk", "seek"].includes(a))
      v = 0;
    this.speed += (v - this.speed) * (1 - Math.exp(-dt * 10));
    this.stride = (this.speed * (env.span || 470)) / 470;
    if (Math.abs(this.speed) > 0.013) this.face = Math.sign(this.speed);
    s.x = clamp(s.x + this.speed * dt);
    if (Math.abs(delta) < 0.025) {
      if (a === "zoom") this.goal = s.x > 0.5 ? 0.04 : 0.96;
      if (a === "walk" || a === "run") this.left = Math.min(this.left, 0.5);
      if (a === "play" && this.age > 0.4) this.enter("swat", 0.8);
    }
    s.energy = clamp(
      s.energy + dt * (a === "sleep" ? 0.007 : fast ? -0.018 : -0.0015),
    );
    s.anger = clamp(s.anger - dt * 0.026);
  }
}
if (typeof module !== "undefined")
  module.exports = { Mind, fresh, merge, validate };
