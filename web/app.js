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
  pace: 1,
  activity: 1,
  visible: true,
  follow: false,
  sound: false,
  ...JSON.parse(localStorage.options || "{}"),
};
let m = new Mind(JSON.parse(localStorage.cat || "null") || fresh(), device);
const motion = new Motion();
let pinned = JSON.parse(localStorage.furniture || "null"),
  nextLeap = 0,
  pendingTreat = false;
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

  if (settings.space !== "compact" && W >= 230 && H >= 230)
    z = Math.min(z, W / 420, H / 268);
  floor = H - 8 * z - (desk ? 0 : Math.min(52, H * 0.065));
  y = clamp(y ?? floor, 100 * z, floor);
  // Preserve height on ordinary option changes. Revalidate old supports after resizing.
  motion.h = Math.min(motion.h, floor / z - 110);
  motion.flight = null;
  world.resize(W, H, z, settings.space);
  if (world.large && pinned && !world.item) restorePiece();
  if (world.item) {
    const span = (W - 156 * z) / z,
      o = obstacle(world.item, span);
    if (Math.abs(m.s.x * span - o.center) < o.gap) {
      if (!o.wall && Math.abs(m.s.x * span - o.center) < 18) {
        motion.support = o.f;
        motion.last = o.f;
        motion.h = o.top;
        m.s.x = o.f.x;
      } else m.s.x = motion.outside(o, m.s.x * span, span) / span;
    }
  }
  if (!world.large && m.visit) {
    m.visit = null;
    m.queue = [];
    m.enter("sit", 3);
  }
}
const px = (u) => 78 * z + u * (W - 156 * z),
  unit = (v) => clamp((v - 78 * z) / (W - 156 * z));
let pressTimer;
function restorePiece() {
  if (!pinned || !furnishings[pinned.kind]) return;
  world.place(m, pinned.kind);
  Object.assign(world.item, pinned, { end: Infinity });
}
function pinPiece(f) {
  pinned = f ? { kind: f.kind, x: f.x, height: f.height } : null;
  localStorage.furniture = JSON.stringify(pinned);
}
function base(f) {
  if (!furnishings[f.kind]) return eventY(f) + 15 * z;
  return floor - (f.kind === "shelf" ? (f.height ?? 73) - 73 : 0) * z;
}
function propCenter(f) {
  return (
    base(f) -
    ({ shelf: 66, post: 50, platform: 59, plant: 38, cushion: 16, blanket: 12 }[
      f.kind
    ] || 29) *
      z
  );
}
function eventY(e) {
  const solid = obstacle(world.item, (W - 156 * z) / z);
  let height = 15 + (1 - e.level) * (floor / z - 65);
  if (e.kind === "butterfly") {
    // Keep the low passes in reach even on a tall phone.
    height = 65 + (0.79 - e.level) * Math.min(450, (floor / z - 97) * 1.95);
  }
  if (e.kind === "leaf") height = 8 + (1 - e.level) * (floor / z - 30);
  if (["yarn", "cup", "mouse", "ladybug"].includes(e.kind))
    height = { yarn: 14, cup: 11, mouse: 8, ladybug: 6 }[e.kind];
  if (solid && !["yarn", "mouse", "cup", "ladybug"].includes(e.kind)) {
    const dx = Math.abs(px(e.x) - px(world.item.x)) / z;
    const lift = clamp((solid.gap + 25 - dx) / 36);
    height = Math.max(height, (solid.rim + 22) * lift * lift * (3 - 2 * lift));
  }
  return floor - height * z;
}
function stopActivity() {
  m.queue = [];
  m.tracking = m.visit = null;
  m.speed = m.stride = 0;
  m.enter("sit", 2);
  toy = null;
}
function placeAt(clientX, clientY) {
  settings.space = "large";
  const kind = $("#piece").value;
  const relocating = world.item?.kind === kind;
  stopActivity();
  world.item = null;
  pinPiece(null);
  resize();
  if (!world.large) {
    openSettings();
    $("#status").textContent = "Make the window larger to place furniture.";
    return;
  }
  world.place(m, kind);
  positionPiece(world.item, clientX, clientY);
  world.item.tryAt = m.t + 1;
  pinPiece(world.item);
  save();
  if (relocating) return;
  if (kind === "window") weatherPlaced();
  else weatherStopped();
}
function positionPiece(f, clientX, clientY) {
  const kind = f.kind;
  const span = (W - 156 * z) / z;
  let pos = unit(clientX);
  const clearance = shapes[kind][2] + 2;
  if (Math.abs(pos - m.s.x) * span < clearance) {
    let side = pos >= m.s.x ? 1 : -1;
    if (
      m.s.x + (side * clearance) / span > 1 ||
      m.s.x + (side * clearance) / span < 0
    )
      side *= -1;
    pos = clamp(m.s.x + (side * clearance) / span);
  }
  Object.assign(f, {
    x: pos,
    end: Infinity,
    tryAt: m.t + 6,
    height:
      kind === "shelf"
        ? clamp((floor - clientY) / z, 73, floor / z - 150)
        : undefined,
  });
}
function offerTreat() {
  pendingTreat = false;
  stopActivity();
  if (world.item && !motion.support) m.face = m.s.x < world.item.x ? -1 : 1;
  else m.face = m.s.x > 0.5 ? -1 : 1;
  m.sequence(["eat", 3.8], ["blink", 2.1]);
}
function dish() {
  const pos = x + 37 * z * m.face;
  oldProps.push([pos - 25 * z, y - 28 * z, 50 * z, 38 * z]);
  prop(
    c,
    "dish",
    pos,
    y,
    z,
    m.t,
    false,
    clamp(Math.min(m.age, m.left) * 5),
    0,
    clamp(1 - m.age / 3.4),
  );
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
      f.kind === "window" ? weatherScene() : undefined,
    );
  }
  if (e && layer) {
    const u = px(e.x),
      v = eventY(e);
    oldProps.push([
      u - 66 * z - 18,
      v - 65 * z - 18,
      132 * z + 36,
      130 * z + 36,
    ]);
    const hit = e.hit && e.kind !== "butterfly" ? clamp((m.t - e.hit) * 4) : 0;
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
  env.dragging = !!down?.piece;
  env.pace = settings.pace;
  env.activity = settings.activity;
  env.span = (W - 156 * z) / z;
  const old = m.s.x * env.span;
  env.obstacle = obstacle(world.item, env.span);
  env.occupied = !!(motion.support || motion.flight || down?.piece);
  m.step(dt, env);
  if (world.item && world.item.born === m.t && !pinned) {
    const f = world.item,
      margin = (shapes[f.kind][2] + 1) / env.span;
    if (Math.abs(f.x - m.s.x) < margin) f.x = m.s.x > 0.5 ? 0 : 1;
  }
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
  const solid = obstacle(world.item, env.span);
  const ceiling = floor / z - 110;
  if (solid?.f.kind === "shelf") {
    solid.top = solid.rim = solid.f.height = clamp(solid.rim, 73, ceiling - 40);
  }
  let edgeHeight = 0;
  if (
    desk &&
    edge &&
    !held &&
    edge.top > 118 * z &&
    edge.top < floor &&
    px(m.s.x) > edge.left + 30 * z &&
    px(m.s.x) < edge.right - 30 * z
  ) {
    const high = (floor - edge.top) / z;
    if (
      !solid ||
      (!m.visit &&
        !motion.support &&
        !motion.flight &&
        high > solid.rim + 12 &&
        Math.abs(old - solid.center) > solid.gap)
    )
      edgeHeight = high;
  }
  const dest = motion.move(
    dt,
    old,
    m.s.x * env.span,
    env.span,
    solid,
    ceiling,
    m.goal * env.span,
    edgeHeight,
    held ? { x: unit(held.x) * env.span, h: (floor - held.y) / z } : null,
  );
  m.s.x = clamp(dest / env.span);
  x = px(m.s.x);
  y = floor - motion.h * z;
  if (motion.flight || Math.abs(dest - old) < 0.01) {
    m.stride = 0;
    if (!motion.flight) m.speed = 0;
  }
  m.air = motion.air;
  m.pitch = motion.pitch;
  m.compress = motion.compress;
  if (pendingTreat && !motion.flight && !motion.v && !held) {
    if (
      motion.support &&
      ["box", "bag", "tunnel"].includes(motion.support.kind)
    ) {
      stopActivity();
      const to = motion.outside(solid, dest, env.span);
      motion.launch(dest, to, 0, solid.rim, null, solid.f, ceiling);
    } else offerTreat();
  }
  const prey = m.tracking?.pursue ? m.tracking : null;
  const target = prey
    ? { x: px(prey.x), y: eventY(prey) }
    : toy && m.a === "play"
      ? toy
      : null;
  const rise = target ? (y - target.y) / z : 0;
  m.look =
    (m.look || 0) +
    (clamp((rise - 38) / 85, 0, 1) - (m.look || 0)) * (1 - Math.exp(-dt * 9));
  if (
    target &&
    !motion.flight &&
    !motion.v &&
    !held &&
    m.t > nextLeap &&
    Math.abs(target.x - x) < 68 * z &&
    rise > 52 &&
    rise < 212 &&
    ceiling - motion.h > 32 &&
    (motion.support || motion.h === 0)
  ) {
    const apex = clamp(rise - 42, 44, 158);
    motion.launch(
      dest,
      dest,
      motion.h,
      motion.h + apex - 42,
      motion.support,
      world.item,
      ceiling,
    );
    nextLeap = m.t + 1.45;
  }
  drawThings(false);
  if (toy && m.t > toy.until && !down) toy = null;
  if (toy?.type === "toy") {
    let bottom = floor - 14;
    if (solid && Math.abs(px(solid.f.x) - toy.x) < (solid.gap - 32) * z)
      bottom -= solid.rim * z;
    if (!down) {
      toy.v = (toy.v || 0) + dt * 1600 * z;
      toy.y += toy.v * dt;
      if (toy.y > bottom) toy.v = toy.v > 80 ? -toy.v * 0.37 : 0;
    }
    toy.y = Math.min(toy.y, bottom);
  }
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
  if (m.a === "eat") dish();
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
      item: world.item && { x: px(world.item.x), y: propCenter(world.item) },
      event: world.event && {
        x: px(world.event.x),
        y: eventY(world.event),
      },
      walking: m.a === "walk" && !m.air && !m.visit && !world.event && !toy,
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
  const f = world.item;
  if (
    !mode &&
    !down.hit &&
    f &&
    Math.abs(e.clientX - px(f.x)) < 65 * z &&
    Math.abs(e.clientY - propCenter(f)) < 58 * z
  ) {
    down.piece = f;
    down.offsetX = e.clientX - px(f.x);
    down.offsetY = e.clientY - (floor - (f.height ?? 73) * z);
  }
  if (mode === "place") {
    clearTimeout(pressTimer);
    return;
  }
  if (mode) {
    clearTimeout(pressTimer);
    toss(e);
  }
};
canvas.onpointermove = (e) => {
  if (!down || down.id !== e.pointerId) return;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6)
    clearTimeout(pressTimer);
  if (mode === "place") return;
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
  if (
    down.piece &&
    down.piece === world.item &&
    (down.moving || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6)
  ) {
    if (!down.moving) {
      down.moving = true;
      if (m.visit || motion.flight) stopActivity();
      motion.support = motion.flight = null;
      motion.v = 0;
    }
    if (motion.support === down.piece || motion.flight?.object === down.piece)
      return;
    positionPiece(
      down.piece,
      e.clientX - down.offsetX,
      e.clientY - down.offsetY,
    );
    down.piece.tryAt = m.t + 8;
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
  if (down.moving) {
    pinPiece(down.piece);
  } else if (mode === "place") {
    if (e.type === "pointerup") placeAt(e.clientX, e.clientY);
    select(mode);
  } else if (held) {
    m.touch("drop", m.s.x);
  } else if (mode) {
    select(mode);
  } else if (!down.pet) {
    const hit = (o, r, dy) =>
      o &&
      Math.abs(px(o.x) - e.clientX) < r * z &&
      Math.abs(
        (o === world.item ? propCenter(o) : base(o) - dy * z) - e.clientY,
      ) <
        r * z;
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
for (const [kind, label] of Object.entries({
  box: "Box",
  bag: "Paper bag",
  bed: "Bed",
  blanket: "Blanket",
  cushion: "Cushion",
  post: "Scratching post",
  platform: "Climbing tree",
  tunnel: "Tunnel",
  plant: "Plant",
  shelf: "Shelf",
  window: "Weather window",
}))
  $("#piece").add(new Option(label, kind));
$("#movePiece").onclick = () => {
  if (!world.item) return;
  $("#piece").value = world.item.kind;
  $("#place").click();
};
$("#place").onclick = () => {
  settings.visible = true;
  save();
  mode = "place";
  panel.close();
};
$("#pin").onchange = (e) => {
  if (!world.item) return;
  pinPiece(e.target.checked ? world.item : null);
  if (!pinned && world.item.kind === "window") weatherStopped();
  world.item.end = pinned ? Infinity : m.t + 35;
};
$("#clear").onclick = () => {
  pinPiece(null);
  weatherStopped();
  stopActivity();
  world.item = null;
  world.change = 0;
  settings.space = "compact";
  resize();
  save();
  panel.close();
};
$("#feed").onclick = () => {
  settings.visible = true;
  pendingTreat = true;
  mode = "";
  panel.close();
  save();
};
$("#mouseToy").onclick = () => {
  settings.visible = true;
  stopActivity();
  world.spawn(m, "mouse");
  world.next = m.t + 32;
  panel.close();
  save();
};
$("#fly").onclick = () => {
  settings.visible = true;
  stopActivity();
  world.spawn(m, "butterfly");
  const butterfly = world.event;
  Object.assign(butterfly, trajectory(butterfly, 0), { age: 0, alpha: 0 });
  world.react(m, butterfly, true);
  world.next = m.t + 32;
  panel.close();
  save();
};
function openSettings() {
  weatherControls();
  $("#pin").checked = !!pinned;
  $("#pin").disabled = $("#movePiece").disabled = !world.item;
  if (world.item) $("#piece").value = world.item.kind;

  $("#coat").selectedIndex = m.s.coat;
  for (let k in settings) {
    let el = $("#" + k),
      prop = el.type === "checkbox" ? "checked" : "value";
    el[prop] = settings[k];
    el.onchange = () => {
      settings[k] =
        prop === "checked" ? el.checked : k === "space" ? el.value : +el.value;
      if (k === "space") world.change = 0;
      resize();
      save();
      if (k === "visible" && !settings.visible && mode) select(mode);
      if (k === "sound") noise();
    };
  }
  panel.showModal();
  reportPanel();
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
function reportPanel() {
  if (desk && panel.open) {
    const { x, y, width, height } = panel.getBoundingClientRect();
    desk.panel({ x, y, width, height });
  }
}
if (desk) {
  new ResizeObserver(reportPanel).observe(panel);
  window.addEventListener("resize", reportPanel);
  $("#town").onpointerenter = () => desk.typing?.(true);
  $("#town").onpointerleave = () => {
    if (document.activeElement !== $("#town")) desk.typing?.(false);
  };
  $("#town").onblur = () => desk.typing?.(false);
  const monitor = $("#monitor");
  monitor.onchange = () =>
    desk.monitor(monitor.value === "all" ? "all" : Number(monitor.value));
  desk.on((event, data) => {
    if (event === "monitors") {
      $("#monitorRow").style.display = "flex";
      monitor.replaceChildren(
        ...data.options.map(
          ({ label, id }, i) =>
            new Option(
              typeof id === "number" ? i + 1 + " · " + label : label,
              id,
            ),
        ),
      );
      monitor.value = String(data.id);
      edge = cursor = null;
      resize();
      reportPanel();
    }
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
    motion.reset();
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
    pinned?.kind || "",
    pinned?.x ?? 0.5,
    hasWindow() ? weatherSnapshot() : null,
    settings.pace,
    settings.activity,
    pinned?.kind === "shelf"
      ? clamp(((pinned.height ?? 73) - 73) / Math.max(1, floor / z - 223))
      : 0,
  ];
};
if (mobile && mobile.called && mobile.called()) m.touch("tap", m.s.x);
