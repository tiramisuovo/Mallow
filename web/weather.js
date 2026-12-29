// Weather consent, approximate coordinates and cached observations are device-local.
let weather = JSON.parse(localStorage.mallowWeather || "null"),
  generation = 0,
  busy = false,
  retryAt = 0;
const refreshPeriod = 1800000;
const hasWindow = () =>
  world.item?.kind === "window" && pinned?.kind === "window";
const message = (text) => ($("#forecast").textContent = text);
function skyKind(n) {
  if (n === 0) return "clear";
  if (n <= 2) return "partly";
  if (n === 3) return "cloud";
  if (n === 45 || n === 48) return "fog";
  if (n >= 95) return "storm";
  if ((n >= 71 && n <= 77) || n === 85 || n === 86) return "snow";
  return "rain";
}
function weatherScene() {
  return weather?.time && Date.now() - weather.time < 10800000
    ? weather
    : {
        kind: "neutral",
        night: new Date().getHours() < 6 || new Date().getHours() >= 19,
      };
}
function weatherSnapshot() {
  if (!Number.isFinite(weather?.lat) || !Number.isFinite(weather?.lon))
    return null;
  const s = weatherScene();
  return {
    lat: weather.lat,
    lon: weather.lon,
    kind: s.kind,
    night: s.night,
    time: weather.time || 0,
  };
}
const requests = new Map();
let serial = 0;
window.weatherReply = (id, data) => {
  const cb = requests.get(id);
  if (cb) {
    requests.delete(id);
    cb(data);
  }
};
async function ask(op, value = "") {
  if (desk?.weather) return desk.weather(op, value);
  if (!mobile?.weather) throw Error("No native provider");
  return new Promise((resolve, reject) => {
    const id = ++serial;
    const timer = setTimeout(() => window.weatherReply(id, null), 18000);
    requests.set(id, (data) => {
      clearTimeout(timer);
      data ? resolve(data) : reject(Error("Unavailable"));
    });
    mobile.weather(id, op, JSON.stringify(value));
  });
}
function weatherControls() {
  $("#weatherSettings").hidden = !hasWindow();
  if (!hasWindow()) return;
  if (!weather)
    message(
      "Choose a city or allow approximate location to see local weather.",
    );
  else if (weather.time)
    message(
      weather.label +
        " · " +
        weather.temp +
        " °C · " +
        new Date(weather.time).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
    );
  else message(weather.label + " · Waiting for weather");
}
function weatherPlaced() {
  openSettings();
  $("#weatherSettings").open = true;
  $("#weatherSettings").scrollIntoView({ block: "nearest" });
  refreshWeather();
}
function weatherStopped() {
  generation++;
  weather = null;
  busy = false;
  retryAt = 0;
  localStorage.removeItem("mallowWeather");
  $("#town").value = "";
  $("#cities").replaceChildren();
  $("#cities").hidden = true;
  mobile?.forgetWeather?.();
  weatherControls();
}
function rounded(point) {
  const lat = Number(point.latitude),
    lon = Number(point.longitude);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  )
    throw Error("No location");
  return { lat: Math.round(lat * 10) / 10, lon: Math.round(lon * 10) / 10 };
}
async function refreshWeather(force = false) {
  if (
    !hasWindow() ||
    !weather ||
    busy ||
    document.hidden ||
    paused ||
    !settings.visible
  )
    return;
  if (
    !force &&
    (Date.now() < retryAt || Date.now() - (weather.time || 0) < refreshPeriod)
  )
    return;
  const token = generation;
  busy = true;
  try {
    if (weather.auto) {
      const point = await ask("locate");
      if (token !== generation || !hasWindow()) return;
      Object.assign(weather, rounded(point));
    }
    const result = await ask("current", { lat: weather.lat, lon: weather.lon });
    if (token !== generation || !hasWindow()) return;
    const cur = result.current;
    if (
      !Number.isInteger(cur?.weather_code) ||
      !Number.isFinite(cur.temperature_2m)
    )
      throw Error();
    Object.assign(weather, {
      kind: skyKind(cur.weather_code),
      night: cur.is_day === 0,
      time: Date.now(),
      temp: Math.round(cur.temperature_2m),
    });
    localStorage.mallowWeather = JSON.stringify(weather);
    weatherControls();
  } catch {
    if (token === generation) {
      retryAt = Date.now() + 300000;
      message(
        weather?.time
          ? "Update unavailable. Showing the last saved reading for up to three hours."
          : "Weather unavailable. Check location permission and internet access, or choose a city.",
      );
    }
  } finally {
    if (token === generation) busy = false;
  }
}
function usePlace(point) {
  if (!hasWindow()) return;
  generation++;
  busy = false;
  retryAt = 0;
  localStorage.removeItem("mallowWeather");
  mobile?.forgetWeather?.();
  weather = point;
  message("Checking local weather…");
  refreshWeather(true);
}
$("#locate").onclick = () =>
  usePlace({ auto: true, label: "Current location" });
$("#searchTown").onclick = async () => {
  const q = $("#town").value.trim(),
    token = generation;
  if (!hasWindow() || q.length < 2) {
    message("Enter a city or town.");
    return;
  }
  const list = $("#cities");
  list.hidden = true;
  message("Looking up places…");
  try {
    const { results = [] } = await ask("search", q);
    if (token !== generation || !hasWindow()) return;
    list.replaceChildren(new Option("Choose a place", ""));
    for (const [i, r] of results.entries())
      list.add(
        new Option(
          [r.name, r.admin1, r.country].filter(Boolean).join(", "),
          String(i),
        ),
      );
    list.hidden = !results.length;
    message(
      results.length
        ? "Choose the correct place."
        : "No match. Try a nearby town.",
    );
    list.onchange = () => {
      if (list.value !== "")
        usePlace({
          ...rounded(results[+list.value]),
          auto: false,
          label: list.selectedOptions[0].text,
        });
    };
  } catch {
    message("City lookup unavailable. Check your connection.");
  }
};
$("#forget").onclick = weatherStopped;
setInterval(() => refreshWeather(), 60000);
document.addEventListener("visibilitychange", () => refreshWeather());
refreshWeather();
