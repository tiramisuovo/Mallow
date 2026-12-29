const $ = (k) => document.querySelector(k),
  canvas = $("canvas"),
  c = canvas.getContext("2d"),
  desk = window.desktop,
  mobile = window.Android;
const device = (localStorage.device ||= id()),
  cat = new Cat(),
  panel = $("dialog");
const settings = {
  size: 100,
  fps: 30,
  visible: true,
  follow: false,
  sound: false,
  ...JSON.parse(localStorage.options || "{}"),
};
let m = new Mind(JSON.parse(localStorage.cat || "null") || fresh(), device);
let previousToy,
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
  env,
  background = document.createElement("canvas"),
  stamp = "";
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
  floor = desk ? H - 6 : H * 0.72 + Math.min(W / 400, H / 535) * 53;
  y = clamp(y ?? floor, 100 * z, floor);
  stamp = "";
}
const px = (u) => 78 * z + u * (W - 156 * z),
  unit = (v) => clamp((v - 78 * z) / (W - 156 * z));
let jump = null;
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
  if (!desk) {
    const key = date.getMinutes() + "-" + date.getHours();
    if (stamp !== key) {
      background.width = canvas.width;
      background.height = canvas.height;
      let b = background.getContext("2d");
      b.scale(canvas.width / W, canvas.height / H);
      room(b, W, H, env);
      stamp = key;
    }
    c.drawImage(background, 0, 0, W, H);
  } else {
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
  env.span = (W - 156 * z) / z;
  m.step(dt, env);
  x = px(m.s.x);
  if (held) {
    jump = null;
    x = held.x;
    y = held.y;
    m.s.x = unit(x);
  } else {
    let target = floor;
    if (
      desk &&
      edge &&
      edge.top > 110 * z &&
      x > edge.left + 20 &&
      x < edge.right - 20 &&
      edge.top < floor
    )
      target = edge.top;
    if (
      !desk &&
      Math.abs(m.s.x - 0.44) < 0.145 &&
      ["sit", "sleep", "groom"].includes(m.a)
    )
      target = H * 0.72 + Math.min(W / 400, H / 535) * 12;
    if (!jump && Math.abs(target - y) > 24 * z) {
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
      m.air = 0;
      y += (target - y) * (1 - Math.exp(-dt * 8));
    }
  }
  if (toy && m.t > toy.until) toy = null;
  if (toy || m.bug != null) {
    let u = toy?.x ?? px(m.bug),
      v = toy?.y ?? y - 50 - 14 * Math.sin(m.t * 6);
    previousToy = { x: u, y: v };
    c.save();
    c.translate(u, v);
    if (toy?.type === "toy") {
      c.fillStyle = "#548c81";
      c.beginPath();
      c.arc(0, 0, 14, 0, 7);
      c.fill();
      c.strokeStyle = "#bde0c2";
      c.lineWidth = 2;
      c.beginPath();
      for (let i = -1; i <= 1; i++) c.ellipse(0, 0, 6, 13, i, 0, 7);
      c.stroke();
    } else {
      c.fillStyle = "#fff5bb";
      c.shadowColor = "#ffbd48";
      c.shadowBlur = 7;
      for (let i of [-1, 1]) {
        c.beginPath();
        c.ellipse(
          i * 4,
          0,
          2 + 2 * Math.abs(Math.sin(m.t * 24)),
          7,
          i * 0.6,
          0,
          7,
        );
        c.fill();
      }
    }
    c.restore();
  }
  cat.draw(c, m, x, y, z, dt);
  if (desk) desk.bounds({ x, y, z, lock: !!down || panel.open || !!mode });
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
  m.touch("play", unit(e.clientX));
}
canvas.onpointerdown = (e) => {
  if (!settings.visible || down || e.button !== 0) return;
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
  if (mode) toss(e);
};
canvas.onpointermove = (e) => {
  if (!down || down.id !== e.pointerId) return;
  if (mode && toy) {
    toy.x = e.clientX;
    toy.y = e.clientY;
    toy.until = m.t + 5;
    m.goal = unit(e.clientX);
    if (m.a !== "play" && m.s.anger < 0.7) m.enter("play", 3, m.goal);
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
  if (!down || down.id !== e.pointerId) return;
  if (held) m.touch("drop", unit(held.x));
  else if (mode) {
    if (desk) select(mode);
  } else if (!down.pet) m.touch("tap", unit(e.clientX));
  held = down = null;
  save();
};
for (let k of ["toy", "bug"]) $("#" + k).onclick = () => select(k);
function openSettings() {
  $("#coat").selectedIndex = m.s.coat;
  for (let k in settings) {
    let el = $("#" + k),
      prop = el.type === "checkbox" ? "checked" : "value";
    el[prop] = settings[k];
    el.onchange = () => {
      settings[k] = prop === "checked" ? el.checked : +el.value;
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
$("#prefs").onclick = openSettings;
$("#done").onclick = () => panel.close();
$("#follow").parentElement.hidden = !desk;
if (!desk) $("#follow").parentElement.style.display = "none";
if (desk) {
  $("nav").hidden = true;
  $("nav").style.display = "none";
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
window.snapshot = () => {
  save();
  const thumb = document.createElement("canvas");
  thumb.width = 480;
  thumb.height = Math.min(920, (480 * H) / W);
  thumb.getContext("2d").drawImage(canvas, 0, 0, thumb.width, thumb.height);
  return thumb.toDataURL("image/jpeg", 0.91).split(",")[1];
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
// Render low-cost home screen alternatives once per visit. The launcher can
// switch scenes later without loading a WebView or running a simulation.
window.widgetScenes = () => {
  save();
  return [1, 8, 13, 18].map((hour, i) => {
    const thumb = document.createElement("canvas");
    thumb.width = 400;
    thumb.height = 650;
    const g = thumb.getContext("2d");
    room(g, 400, 650, cycle(hour));
    if (settings.visible) {
      const pose = new Cat();
      const u = [0.44, 0.14, m.s.x, 0.82][i];
      const action = ["sleep", "stretch", "sit", "groom"][i];
      pose.draw(
        g,
        {
          s: m.s,
          a: action,
          t: 0.5,
          face: u > 0.6 ? -1 : 1,
          age: 1,
          left: 1,
          speed: 0,
        },
        78 + 244 * u,
        i === 0 ? 482 : 520,
        settings.size / 90,
        1,
      );
    }
    return thumb.toDataURL("image/jpeg", 0.88).split(",")[1];
  });
};
