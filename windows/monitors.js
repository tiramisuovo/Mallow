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
  const left = (l - origin.x) / f + d.bounds.x - a.x,
    right = (r - origin.x) / f + d.bounds.x - a.x,
    top = (t - origin.y) / f + d.bounds.y - a.y;
  const hide =
    [2, 3, 4].includes(state) ||
    (l <= origin.x &&
      t <= origin.y &&
      r >= origin.x + d.bounds.width * f - 1 &&
      b >= origin.y + d.bounds.height * f - 1);
  const edge =
    right > 0 && left < a.width && right > left && top > 0 && top < a.height
      ? { left: Math.max(0, left), right: Math.min(a.width, right), top }
      : null;
  return { hide, edge };
}
module.exports = { resolve, contains, scene };
