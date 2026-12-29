const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  screen,
  nativeImage,
  ipcMain,
} = require("electron");
const monitors = require("./monitors");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const readline = require("node:readline");
let win,
  tray,
  watch,
  box,
  interactive = false,
  hidden = false,
  panel = false;
if (!app.requestSingleInstanceLock()) app.quit();
const send = (name, value) => win.webContents.send("command", name, value);
function mouse(active) {
  if (active === interactive) return;
  interactive = active;
  win.setIgnoreMouseEvents(!active);
}
function command(name) {
  if (hidden) return;
  if (name === "settings" || name === "toy" || name === "bug") mouse(true);
  send(name);
}
app.whenReady().then(() => {
  const file = path.join(app.getPath("userData"), "monitor.json");
  let home = new monitors.Home(),
    habitat;
  let preferred,
    active,
    lastX,
    nextMove = 0,
    lastScene;
  try {
    const id = JSON.parse(fs.readFileSync(file, "utf8"));
    if (Number.isInteger(id) || id === "all") preferred = id;
  } catch (error) {
    if (error.code !== "ENOENT") console.warn(error);
  }
  function refresh(host = active?.id) {
    const displays = screen.getAllDisplays();
    if (!displays.length) return;
    const choice = monitors.resolve(
      displays,
      screen.getPrimaryDisplay(),
      preferred,
      host,
    );
    if (preferred === undefined && displays.length > 1) saveChoice(choice.id);
    if (active?.id !== choice.active.id) {
      home = new monitors.Home();
      lastScene = null;
    }
    active = choice.active;
    habitat = active.workArea;
    nextMove = Date.now() + (30 + Math.random() * 30) * 60000;
    if (!win || win.isDestroyed()) return;
    box = null;
    lastX = undefined;
    mouse(false);
    win.setBounds(active.workArea);
    send("monitors", { id: choice.id, options: choice.options });
    if (lastScene) updateScene(lastScene);
  }
  function saveChoice(id) {
    preferred = id;
    try {
      fs.writeFileSync(file, JSON.stringify(id));
    } catch (error) {
      console.warn(error);
    }
  }
  refresh();
  const area = () => habitat;
  win = new BrowserWindow({
    ...area(),
    show: false,
    focusable: false,
    transparent: true,
    backgroundColor: "#00000000",
    frame: false,
    resizable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    fullscreenable: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  win.setIgnoreMouseEvents(true);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.once("ready-to-show", () => {
    if (!hidden) win.showInactive();
  });
  win.loadFile(path.join(__dirname, "../web/index.html"));
  win.webContents.on("did-finish-load", () => refresh());
  for (const event of [
    "display-added",
    "display-removed",
    "display-metrics-changed",
  ])
    screen.on(event, () => refresh());
  ipcMain.on("monitor", (event, id) => {
    if (event.sender !== win.webContents) return;
    if (id !== "all" && !screen.getAllDisplays().some((d) => d.id === id))
      return;
    saveChoice(id);
    refresh();
  });
  // Only a deliberate click in the weather text field needs keyboard input.
  ipcMain.on("typing", (_, enabled) => {
    win.setFocusable(!!panel && enabled === true);
  });
  tray = new Tray(
    nativeImage
      .createFromPath(path.join(__dirname, "../web/icon.png"))
      .resize({ width: 32 }),
  );
  tray.setToolTip("Mallow");
  tray.on("click", () => command("settings"));
  tray.setContextMenu(
    Menu.buildFromTemplate([
      ...[
        ["Settings", "settings"],
        ["Show / hide cat", "visible"],
        ["Throw yarn", "toy"],
        ["Fly moth", "bug"],
      ].map(([label, k]) => ({ label, click: () => command(k) })),
      { type: "separator" },
      { label: "Quit Mallow", click: () => app.quit() },
    ]),
  );
  ipcMain.on("box", (_, b) => (box = b));

  setInterval(() => {
    if (hidden || win.isDestroyed()) return;
    const p = screen.getCursorScreenPoint(),
      a = area(),
      x = p.x - a.x,
      y = p.y - a.y;
    if (
      preferred === "all" &&
      !panel &&
      box?.walking &&
      !box.lock &&
      Date.now() >= nextMove
    ) {
      const displays = screen.getAllDisplays();
      if (displays.length > 1) {
        const i = displays.findIndex((d) => d.id === active.id);
        refresh(displays[(i + 1) % displays.length].id);
        return;
      }
      nextMove = Date.now() + (30 + Math.random() * 30) * 60000;
    }
    const inside = monitors.contains(a, p);
    const pointer = inside ? x : null;
    if (lastX !== pointer) {
      send("pointer", pointer);
      lastX = pointer;
    }
    mouse(
      panel
        ? monitors.contains(panel, { x, y })
        : !!box &&
            (box.lock ||
              (box.item &&
                Math.abs(x - box.item.x) < 65 * box.z &&
                Math.abs(y - box.item.y) < 58 * box.z) ||
              (box.event &&
                Math.hypot(x - box.event.x, y - box.event.y) < 26 * box.z) ||
              (Math.abs(x - box.x) < 64 * box.z &&
                Math.abs(y - box.y + 40 * box.z) < 49 * box.z)),
    );
  }, 40);
  ipcMain.on("panel", (_, open) => {
    panel = open;
    if (!panel) win.setFocusable(false);
  });
  const script = app.isPackaged
    ? path.join(process.resourcesPath, "windows/watch.ps1")
    : path.join(__dirname, "watch.ps1");
  const source = require("node:fs").readFileSync(script, "utf8");
  watch = spawn(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "& {\n" + source + "\n} " + process.pid,
    ],
    { windowsHide: true },
  );
  watch.on("error", (error) => console.warn(error));
  watch.stderr.on("data", (d) => console.warn(String(d)));
  watch.stdin.on("error", (error) => console.warn(error));
  readline.createInterface({ input: watch.stdout }).on("line", (line) => {
    const values = line.split(",").map(Number);
    if (win.isDestroyed()) return;
    if (values.length === 11 && values.every(Number.isFinite)) {
      lastScene = values;
      updateScene(values);
    }
    if (watch.stdin.writable) watch.stdin.write(home.id + "\n");
  });
  function updateScene(values) {
    const origin = screen.dipToScreenPoint({
      x: active.bounds.x,
      y: active.bounds.y,
    });
    const current = monitors.scene(active, origin, values);
    const hide = current.hide;
    const tracked = monitors.scene(active, origin, [0, ...values.slice(7)]);
    if (!hide && !panel && !box?.lock) {
      const next = home.update(
        Date.now(),
        { id: values[5], area: current.area },
        { id: values[6], area: tracked.area },
        box?.walking,
      );
      if (next !== undefined) {
        const bounds = next ?? active.workArea;
        if (Object.keys(bounds).some((k) => bounds[k] !== habitat[k])) {
          habitat = bounds;
          box = null;
          mouse(false);
          win.setBounds(bounds);
        }
      }
    }
    if (hide !== hidden) {
      hidden = hide;
      send("pause", hide);
      if (hide) win.hide();
      else win.showInactive();
    }
  }
});
app.on("before-quit", () => watch?.kill());
app.on("window-all-closed", () => app.quit());

// Only the local page can request weather, and the destinations are fixed.
ipcMain.handle("weather", async (event, op, value) => {
  if (
    !win ||
    event.sender !== win.webContents ||
    event.senderFrame !== win.webContents.mainFrame
  )
    throw Error("Invalid page");
  if (op === "locate") {
    return new Promise((resolve, reject) => {
      const script = `Add-Type -AssemblyName System.Device
$geo = New-Object System.Device.Location.GeoCoordinateWatcher
try {
 if ($geo.TryStart($false,[TimeSpan]::FromSeconds(10))) {
  $p = $geo.Position.Location
  if (!$p.IsUnknown) { @{latitude=[Math]::Round($p.Latitude,1);longitude=[Math]::Round($p.Longitude,1)} | ConvertTo-Json -Compress }
 }
} finally { $geo.Stop(); $geo.Dispose() }`;
      require("node:child_process").execFile(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-Command", script],
        { windowsHide: true, timeout: 14000 },
        (err, stdout) => {
          try {
            if (err) throw err;
            resolve(JSON.parse(stdout));
          } catch {
            reject(Error("Location unavailable"));
          }
        },
      );
    });
  }
  let url;
  if (op === "search" && typeof value === "string" && value.length <= 70) {
    url =
      "https://geocoding-api.open-meteo.com/v1/search?name=" +
      encodeURIComponent(value) +
      "&count=5";
  } else if (
    op === "current" &&
    Number.isFinite(value?.lat) &&
    Number.isFinite(value?.lon) &&
    Math.abs(value.lat) <= 90 &&
    Math.abs(value.lon) <= 180
  ) {
    url =
      "https://api.open-meteo.com/v1/forecast?latitude=" +
      value.lat.toFixed(1) +
      "&longitude=" +
      value.lon.toFixed(1) +
      "&current=weather_code,is_day,temperature_2m";
  } else throw Error("Invalid weather request");
  const res = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(9500),
  });
  if (!res.ok) throw Error("Weather offline");
  return res.json();
});
