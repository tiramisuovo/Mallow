const $ = (k) => document.querySelector(k),
  canvas = $("canvas"),
  c = canvas.getContext("2d"),
  desk = window.desktop,
  mobile = window.Android;
const device = (localStorage.device ||= id()),
  cat = new Cat(),
  panel = $("dialog");
const settings = {
  space: "auto",
  size: 100,
  fps: 30,
  visible: true,
  follow: false,
  sound: false,
  ...JSON.parse(localStorage.options || "{}"),
};
let m = new Mind(JSON.parse(localStorage.cat || "null") || fresh(), device);
let world = new World(),
  oldProps = [],
  previousToy,
  W,
  H,
  z,
  x,
  y,
  floor,
  edge = null,
  cursor = null,
  toy = null,
  down = null,
  held = null,
  mode = "",
  audioCtx,
  last = 0,
  paused = false,
  env;
function cycle(hour) {
  const sun = clamp((hour - 6) / 12);
  return {
    hour,
    sun,
    light: clamp(0.5 + 5 * Math.sin((Math.PI * (hour - 6)) / 12)),
    objects: [0.08, 0.47, 0.9],
  };
}
function save() {
  localStorage.cat = JSON.stringify(m.save());
  localStorage.options = JSON.stringify(settings);
}
function resize() {
  W = innerWidth;
  H = innerHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  canvas.style.width = W + "px";
  canvas.style.height = H + "px";
  c.scale(ratio, ratio);
  z = Math.min(
    (settings.size / 100) * (desk ? 1.12 : Math.min(W / 355, H / 490)),
    W / 175,
    H / 155,
  );
  floor = H - 8 * z;
  y = clamp(y ?? floor, 100 * z, floor);
  jump = null;
  world.resize(W, H, z, settings.space);
  if (!world.large && m.visit) {
    m.visit = null;
    m.queue = [];
    m.enter("sit", 3);
  }
}
const px = (u) => 78 * z + u * (W - 156 * z),
  unit = (v) => clamp((v - 78 * z) / (W - 156 * z));
let landing = desk ? 1 : 0.81,
  jump = null,
  pressTimer;
function ground(level) {
  return 115 * z + level * (floor - 115 * z);
}
function base(f) {
  return ["shelf", "platform"].includes(f.kind)
    ? Math.max(ground(f.level), Math.min(floor, 219 * z))
    : ground(f.level);
}
function drawThings(layer) {
  const f = world.item,
    e = world.event;
  if (f) {
    const u = px(f.x),
      v = base(f);
    if (!layer) oldProps.push([u - 83 * z, v - 125 * z, 166 * z, 150 * z]);
    prop(
      c,
      f.kind,
      u,
      v,
      z,
      m.t,
      layer,
      clamp(Math.min(m.t - f.born, f.end - m.t) * 1.6),
      0,
      f.load || 0,
    );
  }
  if (e && layer) {
    const u = px(e.x),
      v = ground(e.level) - 15 * z;
    oldProps.push([
      u - 66 * z - 18,
      v - 65 * z - 18,
      132 * z + 36,
      130 * z + 36,
    ]);
    const hit = e.hit ? clamp((m.t - e.hit) * 4) : 0;
    prop(
      c,
      e.kind,
      u + hit * 14 * z,
      v - 18 * z * Math.sin(hit * Math.PI),
      z,
      m.t,
      false,
      e.alpha,
      e.angle + (hit * Math.PI) / 2,
    );
  }
}
function frame(now) {
  if (paused || document.hidden) return;
  const elapsed = now - last;
  const fps = !settings.visible
    ? 2
    : m.a === "sleep" && m.age > 2
      ? Math.min(12, settings.fps)
      : settings.fps;
  if (elapsed < 1000 / fps - 1) return;
  last = now;
  const dt = Math.min(0.1, elapsed / 1000),
    date = new Date();
  env = cycle(date.getHours() + date.getMinutes() / 60);
  if (desk && edge) env.objects.push(unit((edge.left + edge.right) / 2));
  if (cursor != null && settings.follow) env.cursor = unit(cursor);
  {
    for (const rect of oldProps) c.clearRect(...rect);
    oldProps = [];
    // Clear just the previous sprite and prop bounds on large desktops.
    if (x != null) c.clearRect(x - 135 * z, y - 165 * z, 270 * z, 260 * z);
    if (previousToy)
      c.clearRect(previousToy.x - 36, previousToy.y - 36, 72, 72);
    previousToy = null;
  }
  if (!settings.visible) {
    desk?.bounds(null);
    return;
  }
  env.world = world;
  env.span = (W - 156 * z) / z;
  const previous = m.a;
  m.step(dt, env);
  if (
    !m.tracking &&
    !m.visit &&
    previous !== m.a &&
    ["walk", "run", "zoom"].includes(m.a)
  )
    landing = desk && Math.random() < 0.55 ? 1 : 0.06 + Math.random() * 0.92;
  x = px(m.s.x);
  const cushion = world.item;
  if (cushion?.kind === "cushion") {
    const pressure =
      m.visit !== cushion || m.a === "walk"
        ? 0
        : m.a === "knead"
          ? 0.78 + 0.2 * Math.sin(m.t * 7)
          : 1;
    cushion.load =
      (cushion.load || 0) +
      (pressure - (cushion.load || 0)) * (1 - Math.exp(-dt * 8));
  }
  if (m.visit || m.tracking || toy) jump = null;
  if (held) {
    jump = null;
    x = held.x;
    y = held.y;
    m.s.x = unit(x);
  } else {
    let target = clamp(landing * (floor - 115 * z) + 115 * z, 115 * z, floor);
    if (
      desk &&
      edge &&
      edge.top > 110 * z &&
      x > edge.left + 20 &&
      x < edge.right - 20 &&
      edge.top < floor
    )
      target = edge.top;

    if (m.visit) {
      const f = m.visit,
        at = m.a !== "walk";
      const up = at
        ? {
            cushion: 25 - 6 * (f.load || 0),
            shelf:
              m.a === "sniff"
                ? 0
                : m.a === "climb"
                  ? 73 * clamp(m.age * 1.4)
                  : 73,
            bed: 15,
            blanket: 18,
            platform:
              m.a === "sniff"
                ? 0
                : m.a === "climb"
                  ? 109 * clamp(m.age * 1.4)
                  : 109,
          }[f.kind] || 0
        : 0;
      target = base(f) - up * z;
      if (m.a === "hide") target += 8 * z;
      if (m.a === "peek") target -= 2 * z;
      if (at && !["post", "plant"].includes(f.kind))
        m.s.x += (f.x - m.s.x) * (1 - Math.exp(-dt * 8));
    } else if (
      m.tracking &&
      ["run", "walk", "pounce", "swat", "stalk", "sniff"].includes(m.a)
    ) {
      target = ground(m.tracking.level);
    } else if (toy && ["play", "pounce", "swat"].includes(m.a))
      target = clamp(toy.y + 30 * z, 115 * z, floor);
    if (
      !m.visit &&
      !m.tracking &&
      !toy &&
      !jump &&
      Math.abs(target - y) > 24 * z
    ) {
      jump = {
        from: y,
        to: target,
        time: 0,
        duration: clamp(Math.sqrt(Math.abs(y - target) / 1550), 0.32, 0.9),
      };
    }
    if (jump) {
      const u = clamp((jump.time += dt) / jump.duration);
      const rise = jump.to < jump.from;
      const progress = rise ? 1 - (1 - u) ** 2 : u * u;
      y =
        jump.from +
        (jump.to - jump.from) * progress -
        13 * z * Math.sin(Math.PI * u);
      m.air = Math.sin(Math.PI * u);
      if (u === 1) jump = null;
    } else {
      m.air = m.a === "climb" ? Math.sin(Math.PI * clamp(m.age)) : 0;
      y += (target - y) * (1 - Math.exp(-dt * 8));
    }
  }
  drawThings(false);
  if (toy && m.t > toy.until) toy = null;
  if (toy || m.bug != null) {
    let u = toy?.x ?? px(m.bug),
      v = toy?.y ?? y - 50 - 14 * Math.sin(m.t * 6);
    previousToy = { x: u, y: v };
    prop(
      c,
      toy?.type === "toy" ? "yarn" : "butterfly",
      u,
      v,
      1,
      m.t,
      false,
      1,
      toy?.type === "toy" ? m.t * 2 : 0,
    );
  }
  cat.draw(c, m, x, y, z, dt);
  drawThings(true);
  if (m.a === "sleep" || (["blink", "roll"].includes(m.a) && m.age < 1.7)) {
    const night = m.a === "sleep",
      phase = night ? (m.age % 3) / 3 : m.age / 1.7;
    c.save();
    c.globalAlpha = Math.sin(Math.PI * phase) * 0.86;
    c.font = "bold " + 16 * z + "px system-ui";
    c.fillStyle = night ? "#b0c8ee" : "#f08086";
    c.shadowColor = "#67353266";
    c.shadowBlur = 2;
    c.fillText(
      night ? "z" : "♥",
      x + 24 * m.face * z,
      y - (night ? 57 + phase * 35 : 80 + phase * 24) * z,
    );
    c.restore();
  }
  if (desk)
    desk.bounds({
      x,
      y,
      z,
      item: world.item && { x: px(world.item.x), y: base(world.item) - 35 * z },
      event: world.event && {
        x: px(world.event.x),
        y: ground(world.event.level) - 15 * z,
      },
      lock: !!down || panel.open || !!mode,
    });
}
function loop(now) {
  frame(now);
  requestAnimationFrame(loop);
}
function noise() {
  if (!settings.sound) return;
  audioCtx ??= new AudioContext();
  const ac = audioCtx,
    buffer = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate),
    samples = buffer.getChannelData(0);
  let low = 0;
  for (let i = 0; i < samples.length; i++) {
    let t = i / ac.sampleRate;
    low = 0.975 * low + 0.025 * (Math.random() - 0.5);
    samples[i] =
      Math.sin((Math.PI * t) / 1.5) *
      (0.55 + 0.45 * Math.sin(151 * t)) *
      (low + 0.035 * Math.sin(314 * t));
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.connect(ac.destination);
  src.start();
}
function select(k) {
  mode = mode === k ? "" : k;
  for (let n of ["toy", "bug"]) $("#" + n).classList.toggle("on", mode === n);
}
function toss(e) {
  toy = { x: e.clientX, y: e.clientY, type: mode, until: m.t + 5 };
  m.touch("play", unit(e.clientX), mode === "toy" ? "yarn" : "butterfly");
}
canvas.onpointerdown = (e) => {
  if (down || e.button !== 0) return;
  if (!desk)
    pressTimer = setTimeout(() => {
      if (!held && !down?.pet && !mode) {
        down = null;
        openSettings();
      }
    }, 720);
  if (!settings.visible) return;
  canvas.setPointerCapture(e.pointerId);
  down = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    time: m.t,
    hit:
      Math.abs(e.clientX - x) < 64 * z &&
      Math.abs(e.clientY - y + 40 * z) < 50 * z,
  };
  if (mode) {
    clearTimeout(pressTimer);
    toss(e);
  }
};
canvas.onpointermove = (e) => {
  if (!down || down.id !== e.pointerId) return;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6)
    clearTimeout(pressTimer);
  if (mode && toy) {
    toy.x = e.clientX;
    toy.y = e.clientY;
    toy.until = m.t + 5;
    m.goal = unit(e.clientX);
    if (m.a !== "play" && m.s.anger < 0.7) {
      m.queue = [];
      m.enter("play", 3, m.goal);
    }
    return;
  }
  if (!down.hit) return;
  let d = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  if (held || (!down.pet && d > 6 && m.t - down.time > 0.32)) {
    if (!held) m.touch("hold");
    held = {
      x: px(unit(e.clientX)),
      y: clamp(e.clientY + 50 * z, 125 * z, floor),
    };
  } else if (d > 12 && !down.pet) {
    down.pet = true;
    m.touch("pet");
    if (m.a === "blink" || m.a === "roll") noise();
  }
};
canvas.onpointerup = canvas.onpointercancel = (e) => {
  clearTimeout(pressTimer);
  if (!down || down.id !== e.pointerId) return;
  if (held) {
    landing = clamp((held.y - 115 * z) / (floor - 115 * z));
    m.touch("drop", unit(held.x));
  } else if (mode) {
    select(mode);
  } else if (!down.pet) {
    const hit = (o, r, dy) =>
      o &&
      Math.abs(px(o.x) - e.clientX) < r * z &&
      Math.abs(base(o) - dy * z - e.clientY) < r * z;
    if (!down.hit && m.a !== "sleep" && hit(world.event, 29, 15))
      world.react(m, world.event, true);
    else if (!down.hit && m.a !== "sleep" && hit(world.item, 64, 40))
      world.visit(m, env);
    else m.touch("tap", unit(e.clientX));
  }
  held = down = null;
  save();
};
for (let k of ["toy", "bug"])
  $("#" + k).onclick = () => {
    if (settings.visible) select(k);
    panel.close();
  };
function openSettings() {
  $("#coat").selectedIndex = m.s.coat;
  for (let k in settings) {
    let el = $("#" + k),
      prop = el.type === "checkbox" ? "checked" : "value";
    el[prop] = settings[k];
    el.onchange = () => {
      settings[k] =
        prop === "checked" ? el.checked : k === "space" ? el.value : +el.value;
      resize();
      save();
      if (k === "visible" && !settings.visible && mode) select(mode);
      if (k === "sound") noise();
    };
  }
  desk?.panel(true);
  panel.showModal();
}
$("#coat").onchange = (e) => {
  m.s.coat = e.target.selectedIndex;
  m.s.coatTime = Date.now();
  save();
};
canvas.oncontextmenu = (e) => e.preventDefault();
$("#done").onclick = () => panel.close();
$("#follow").parentElement.hidden = !desk;
if (!desk) $("#follow").parentElement.style.display = "none";
if (desk) {
  desk.on((event, data) => {
    if (event === "pointer") cursor = data;
    if (event === "scene") {
      edge = data.edge;
    }
    if (event === "settings") openSettings();
    if ((event === "toy" || event === "bug") && settings.visible) select(event);
    if (event === "visible") {
      settings.visible = !settings.visible;
      if (mode) select(mode);
      save();
    }
    if (event === "pause") {
      paused = data;
      if (paused) save();
      else m.wake(Date.now());
    }
  });
  window.oncontextmenu = (e) => {
    e.preventDefault();
    if (mode) select(mode);
    else openSettings();
  };
}
window.importCat = (raw) => {
  try {
    let other = validate(JSON.parse(raw));
    if (other.cat !== m.data.cat) {
      if (
        !confirm(
          "Replace this cat with the imported one? Export first to keep a copy.",
        )
      )
        return;
    } else other = merge(m.data, other);
    m = new Mind(other, device);
    world = new World();
    resize();
    save();
    $("#coat").selectedIndex = m.s.coat;
    $("#status").textContent = "Cat synced";
  } catch {
    $("#status").textContent = "Could not read this save.";
  }
};
$("#send").onclick = () => {
  save();
  if (mobile) return mobile.write(localStorage.cat);
  const link = document.createElement("a");
  link.href =
    "data:application/json;charset=utf-8," +
    encodeURIComponent(localStorage.cat);
  link.download = "Mallow.json";
  link.click();
};
$("#receive").onclick = () => (mobile ? mobile.read() : $("#file").click());
$("#file").onchange = async (e) => {
  if (e.target.files[0]) window.importCat(await e.target.files[0].text());
  e.target.value = "";
};
window.onresize = resize;
resize();
save();
setInterval(() => {
  if (!document.hidden && !paused) save();
}, 15000);
window.onpagehide = save;
document.onvisibilitychange = () =>
  document.hidden ? save() : m.wake(Date.now());
window.onkeydown = (e) => {
  if (e.key === "Escape" && mode) select(mode);
};
requestAnimationFrame(loop);
panel.onclose = () => desk?.panel(false);
window.widgetState = () => {
  save();
  return [
    m.s.coat,
    settings.size,
    settings.visible,
    m.s.x,
    m.a,
    settings.fps,
    m.data.traits[2],
    settings.space,
    world.item?.kind || "",
    m.nap,
  ];
};
if (mobile && mobile.called && mobile.called()) m.touch("tap", m.s.x);
