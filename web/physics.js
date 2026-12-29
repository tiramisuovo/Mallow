// Feet and obstacle heights are measured upwards from the work area bottom.
// Each shape describes the solid rim, the resting surface and approach clearance.
const shapes = {
  box: [55, 3, 112],
  bag: [61, 3, 106],
  tunnel: [63, 4, 115],
  bed: [38, 15, 113],
  cushion: [34, 25, 113],
  blanket: [28, 19, 111],
  platform: [111, 111, 118],
  window: [13, 13, 120],
  shelf: [73, 73, 124],
  post: [99, null, 59],
  plant: [83, null, 80],
};
function obstacle(f, span) {
  if (!f) return null;
  let [rim, top, gap] = shapes[f.kind];
  if (f.kind === "shelf") rim = top = f.height ?? 73;
  if (f.kind === "cushion") top -= 6 * (f.load || 0);
  return { f, center: f.x * span, rim, top, gap, wall: top === null };
}
const boundTo = (v, max) => Math.max(0, Math.min(max, v));
class Motion {
  constructor() {
    this.reset();
  }
  reset() {
    this.h = 0;
    this.v = 0;
    this.flight = null;
    this.support = null;
    this.last = null;
    this.air = this.pitch = this.compress = 0;
  }
  // Select the nearest free side. The destination must leave room for the entire cat.
  outside(o, from, span) {
    const side = from < o.center ? -1 : 1;
    const x = o.center + side * o.gap;
    return x >= 0 && x <= span ? x : o.center - side * o.gap;
  }
  launch(x, to, height, rim, seat, object, ceiling) {
    const g = 1600,
      apex = Math.min(ceiling, Math.max(this.h, height, rim) + 42);
    const rise = Math.sqrt((2 * Math.max(0, apex - this.h)) / g);
    const fall = Math.sqrt((2 * Math.max(0, apex - height)) / g);
    const clear = Math.sqrt((2 * Math.max(0, apex - rim)) / g);
    this.flight = {
      x,
      to,
      apex,
      rise,
      clear,
      time: -0.13,
      duration: rise + fall,
      seat,
      object,
    };
    this.support = null;
  }
  move(dt, old, want, span, o, ceiling, goal, edge = 0, held = null) {
    const prev = this.h;
    this.air = this.pitch = 0;
    this.compress *= Math.exp(-dt * 14);
    if (this.last !== o?.f) {
      this.flight = null;
      this.support = null;
      this.last = o?.f;
    }
    if (held) {
      this.flight = null;
      this.support = null;
      this.v = 0;
      this.h = boundTo(held.h, ceiling);
      let x = held.x;
      if (o) {
        // Sweep even a single large touch move; lift over the rim before crossing.
        const near =
          Math.min(old, x) < o.center + o.gap &&
          Math.max(old, x) > o.center - o.gap;
        if (near) this.h = Math.max(this.h, o.rim + 8);
      }
      return boundTo(x, span);
    }
    // Start the spring before reaching the object. Use the extra space
    // for forward travel while rising, without crossing the solid rim.
    if (
      o &&
      !o.wall &&
      !this.flight &&
      !this.support &&
      this.h === 0 &&
      Math.abs(goal - o.center) < o.gap &&
      Math.abs(old - o.center) > o.gap &&
      Math.abs(want - o.center) < o.gap + 50 &&
      Math.abs(want - o.center) < Math.abs(old - o.center)
    ) {
      this.launch(old, o.center, o.top, o.rim, o.f, o.f, ceiling);
      this.flight.gate = this.outside(o, old, span);
    }
    if (o && this.support === o.f && !this.flight) {
      this.h = o.top;
      const leaving =
        Math.abs(goal - o.center) > 21 && Math.abs(want - old) > 0.001;
      if (!leaving) return o.center;
      const gate = this.outside(o, goal, span);
      const follow =
        Math.sign(gate - o.center) *
        Math.min(60, Math.max(0, Math.abs(goal - o.center) - o.gap));
      this.launch(
        o.center,
        boundTo(gate + follow, span),
        0,
        o.rim,
        null,
        o.f,
        ceiling,
      );
      this.flight.exit = gate;
    }
    if (
      !this.flight &&
      o &&
      Math.abs(want - o.center) < o.gap &&
      this.h < o.rim + 1
    ) {
      const outside = this.outside(o, old, span);
      if (o.wall) {
        want = outside;
      } else if (Math.abs(old - o.center) < 1 && this.h > o.top && this.v < 0) {
        this.h += this.v * dt - 800 * dt * dt;
        this.v -= 1600 * dt;
        if (this.h <= o.top) {
          this.h = o.top;
          this.v = 0;
          this.support = o.f;
        }
        return o.center;
      } else if (Math.abs(old - o.center) < 1 && this.h >= o.top) {
        this.support = o.f;
        this.h = o.top;
        this.v = 0;
        return o.center;
      } else if (this.h < o.rim && Math.abs(old - o.center) < o.gap - 1) {
        // Resolve a newly placed obstacle or viewport resize without tunnelling.
        want = outside;
      } else if (this.h < 1) {
        this.launch(outside, o.center, o.top, o.rim, o.f, o.f, ceiling);
      }
    }
    if (this.flight) {
      const j = this.flight;
      j.time += dt;
      if (j.time < 0) {
        this.compress = Math.sin((Math.PI * (j.time + 0.13)) / 0.13);
        return j.x;
      }
      if (j.time >= j.duration) {
        this.support = j.seat;
        this.h = j.seat ? o.top : 0;
        this.v = 0;
        this.flight = null;
        this.compress = 0.85;
        return j.to;
      }
      const t = j.time - j.rise;
      this.h = j.apex - 800 * t * t;
      this.air = Math.sin((Math.PI * j.time) / j.duration);
      this.pitch = 0.32 * this.air * Math.tanh(t * 7);
      const start = j.gate ?? j.x;
      if (j.gate != null && t < -j.clear) {
        return j.x + ((start - j.x) * j.time) / (j.rise - j.clear);
      }
      if (j.exit != null && t > j.clear) {
        return (
          j.exit +
          ((j.to - j.exit) * (t - j.clear)) / (j.duration - j.rise - j.clear)
        );
      }
      const u = boundTo(0.5 + t / (2 * Math.max(j.clear, 0.001)), 1);
      return (
        start + ((j.exit ?? j.to) - start) * u * (0.72 + 0.28 * u * (3 - 2 * u))
      );
    }
    // Window tops are one-way perches. Leaving them or releasing a drag starts free fall.
    let ground = edge;
    if (o && Math.abs(want - o.center) < o.gap) {
      if (this.h >= o.rim) {
        if (
          !o.wall &&
          Math.abs(want - o.center) < 24 &&
          this.h + this.v * dt - 800 * dt * dt <= o.rim
        ) {
          this.h += this.v * dt - 800 * dt * dt;
          this.v -= 1600 * dt;
          if (this.h <= o.top) {
            this.h = o.top;
            this.v = 0;
            this.support = o.f;
          }
          return o.center;
        }
        if (this.h + this.v * dt - 800 * dt * dt < o.rim)
          want = this.outside(o, want, span);
      }
    }
    if (ground > this.h + 1 && this.v === 0 && this.h === 0)
      this.v = Math.sqrt(3200 * ground);
    this.h += this.v * dt - 800 * dt * dt;
    this.v -= 1600 * dt;
    if (ground > prev + 1 && this.v > 0 && this.h >= ground - 1) {
      this.h = ground;
      this.v = 0;
    }
    if (this.v <= 0 && this.h <= ground) {
      if (prev > ground + 1) this.compress = Math.min(1, -this.v / 600);
      this.h = ground;
      this.v = 0;
    }
    this.air = this.v === 0 ? 0 : Math.min(1, Math.abs(this.v) / 400);
    return boundTo(want, span);
  }
}
if (typeof module !== "undefined")
  module.exports = { Motion, obstacle, shapes };
