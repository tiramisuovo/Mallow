// Keep the preferred display separate from the temporary host during hotplug.
function resolve(displays, primary, preference, host) {
  const id =
    preference ?? (displays.find((d) => d.id !== primary.id) || primary).id;
  const active =
    displays.find((d) => d.id === (id === "all" ? host : id)) || primary;
  const options = displays.map((d) => ({
    id: d.id,
    label: [
      d.label || "Display",
      Math.round(d.size.width * d.scaleFactor) +
        "×" +
        Math.round(d.size.height * d.scaleFactor),
      d.id === primary.id ? "Primary" : "",
    ]
      .filter(Boolean)
      .join(" · "),
  }));
  if (id !== "all" && active.id !== id)
    options.push({ id, label: "Disconnected · using primary" });
  options.push({ id: "all", label: "All monitors" });
  return { active, id, options };
}
function contains(a, p) {
  return (
    p.x >= a.x && p.x < a.x + a.width && p.y >= a.y && p.y < a.y + a.height
  );
}
// The watcher reports physical pixels. Convert relative to this display's
// native origin so neighbouring monitors' scale factors never enter the math.
function scene(d, origin, [state, l, t, r, b]) {
  const f = d.scaleFactor,
    a = d.workArea;
  const hide =
    [2, 3, 4].includes(state) ||
    (l <= origin.x &&
      t <= origin.y &&
      r >= origin.x + d.bounds.width * f - 1 &&
      b >= origin.y + d.bounds.height * f - 1);
  const x = Math.max(a.x, d.bounds.x + Math.ceil((l - origin.x) / f));
  const y = Math.max(a.y, d.bounds.y + Math.ceil((t - origin.y) / f));
  const right = Math.min(
    a.x + a.width,
    d.bounds.x + Math.floor((r - origin.x) / f),
  );
  const bottom = Math.min(
    a.y + a.height,
    d.bounds.y + Math.floor((b - origin.y) / f),
  );
  const width = right - x,
    height = bottom - y;
  return {
    hide,
    area: width >= 360 && height >= 280 ? { x, y, width, height } : null,
  };
}

// A foreground change is a candidate for the next stay, never a command
// to move. Keep tracking the same HWND even when another app has focus.
class Home {
  id = 0;
  until = 0;
  update(now, current, tracked, walking) {
    if (this.id && tracked.id !== this.id) return;
    if (this.id && !tracked.area) {
      this.id = 0;
      this.until = Math.max(this.until, now + 5 * 60000);
    }
    if (
      now >= this.until &&
      current.area &&
      current.id &&
      (!this.id || walking)
    ) {
      this.id = current.id;
      this.until = now + (30 + Math.random() * 30) * 60000;
      return current.area;
    }
    return this.id ? tracked.area : null;
  }
}
module.exports = { resolve, contains, scene, Home };
