const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  screen,
  nativeImage,
  ipcMain,
} = require("electron");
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
  const area = () => screen.getPrimaryDisplay().workArea;
  win = new BrowserWindow({
    ...area(),
    show: false,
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
  screen.on("display-metrics-changed", () => win.setBounds(area()));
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
  let lastX;
  setInterval(() => {
    if (hidden || win.isDestroyed()) return;
    const p = screen.getCursorScreenPoint(),
      a = area(),
      x = p.x - a.x,
      y = p.y - a.y;
    if (lastX !== x) {
      send("pointer", x);
      lastX = x;
    }
    mouse(
      panel ||
        (!!box &&
          (box.lock ||
            (box.item &&
              Math.abs(x - box.item.x) < 65 * box.z &&
              Math.abs(y - box.item.y) < 58 * box.z) ||
            (box.event &&
              Math.hypot(x - box.event.x, y - box.event.y) < 26 * box.z) ||
            (Math.abs(x - box.x) < 64 * box.z &&
              Math.abs(y - box.y + 40 * box.z) < 49 * box.z))),
    );
  }, 40);
  ipcMain.on("panel", (_, open) => {
    panel = open;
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
  readline.createInterface({ input: watch.stdout }).on("line", (line) => {
    const [state, l, t, r, b] = line.split(",").map(Number);
    if (!Number.isFinite(b) || win.isDestroyed()) return;
    const { bounds, scaleFactor: f } = screen.getPrimaryDisplay(),
      a = area();
    const hide =
      [2, 3, 4].includes(state) ||
      (l <= 0 &&
        t <= 0 &&
        r >= bounds.width * f - 1 &&
        b >= bounds.height * f - 1);
    if (hide !== hidden) {
      hidden = hide;
      send("pause", hide);
      if (hide) win.hide();
      else win.showInactive();
    }
    if (r > l || !win.isFocused())
      send("scene", {
        edge:
          r > l
            ? { left: l / f - a.x, top: t / f - a.y, right: r / f - a.x }
            : null,
      });
  });
});
app.on("before-quit", () => watch?.kill());
app.on("window-all-closed", () => app.quit());
