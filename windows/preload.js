const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("desktop", {
  monitor: (id) => ipcRenderer.send("monitor", id),
  typing: (enabled) => ipcRenderer.send("typing", enabled),
  weather: (op, value) => ipcRenderer.invoke("weather", op, value),
  panel: (open) => ipcRenderer.send("panel", open),
  bounds: (box) => ipcRenderer.send("box", box),
  on: (fn) => ipcRenderer.on("command", (_, name, value) => fn(name, value)),
});
